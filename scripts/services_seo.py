# SEO слой за подстраниците на услугите: title, H1, description, встъпителен абзац, въпроси и свързани страници.
# Основните текстове са в services_data.py. Генерира се със scripts/make-services.py.
# Аделина е психолог (КПТ обучение в ход): не ползвайте „психотерапевт“ и „лечение“, докато тя не го потвърди.
SEO = {
  "trevozhnost": {
    "bg": {
      "title": "Тревожност и панически атаки – психолог в София",
      "h1": "Помощ при тревожност, панически атаки и стрес в София",
      "desc": "Психолог в София за тревожност, панически атаки и стрес. Как се проявяват, кога да потърсите помощ и как работим с КПТ. На Петте кьошета и онлайн.",
      "intro": "Казвам се Аделина Станева, психолог в София. Работя с възрастни, при които тревожността, паническите атаки или стресът са започнали да пречат на ежедневието. Срещаме се в кабинета на Петте кьошета или онлайн.",
      "faq": [
        ("Опасна ли е паническата атака?", "Сама по себе си паническата атака не е опасна и отминава, дори когато усещането е много силно. Част от признаците приличат на тези при други заболявания, затова при първа атака или при болка в гърдите потърсете лекар."),
        ("Каква е разликата между тревожност и паническа атака?", "Тревожността обикновено се натрупва постепенно и може да продължи с дни или седмици. Паническата атака идва внезапно, достига върха си за минути и след това отшумява. Двете често вървят заедно, защото страхът от нова атака поддържа тревожността."),
        ("Може ли да работим онлайн?", "Да. Онлайн срещата е 50 минути, по видеоразговор, и е подходяща, ако живеете извън София или ви е трудно да пътувате заради тревожността."),
      ],
      "articles": [("/statii/blizak-s-trevozhnost/", "Как да помогнете на близък с тревожност"), ("/statii/parva-sreshta-s-psiholog/", "Какво да очаквате от първата среща с психолог")],
    },
    "en": {
      "title": "Anxiety and panic attacks – psychologist in Sofia",
      "h1": "Help with anxiety, panic attacks and stress in Sofia",
      "desc": "English-speaking psychologist in Sofia for anxiety, panic attacks and stress. The signs, when to reach out and how we work with CBT. In person or online.",
      "intro": "I'm Adelina Staneva, a psychologist in Sofia. I work in English with adults whose anxiety, panic attacks or stress have started to get in the way of daily life. We meet at the office in Pette Kyosheta or online.",
      "faq": [
        ("Is a panic attack dangerous?", "A panic attack is not dangerous in itself and it passes, even when it feels very intense. Some of the signs resemble those of other conditions, so see a doctor after a first attack or if you have chest pain."),
        ("What is the difference between anxiety and a panic attack?", "Anxiety usually builds up gradually and can last for days or weeks. A panic attack comes suddenly, peaks within minutes and then fades. The two often go together, because the fear of another attack keeps the anxiety going."),
        ("Can we work online?", "Yes. An online session is a 50-minute video call. It suits you if you live outside Sofia or if anxiety makes it hard to travel."),
      ],
    },
    "related": ["pregaryane", "samootsenka"],
  },
  "pregaryane": {
    "bg": {
      "title": "Професионално прегаряне (бърнаут) – психолог в София",
      "h1": "Помощ при професионално прегаряне и житейски кризи в София",
      "desc": "Изтощение, което не минава с почивка? Психолог в София за професионално прегаряне (бърнаут) и житейски кризи. На Петте кьошета и онлайн.",
      "intro": "Казвам се Аделина Станева, психолог в София. Помагам на хора с професионално прегаряне (бърнаут) и на хора, които минават през труден период или голяма промяна. Срещаме се на Петте кьошета или онлайн.",
      "faq": [
        ("Как да различа умората от прегарянето?", "Обикновената умора намалява след сън, почивни дни или отпуска. При прегарянето изтощението се връща веднага щом се върнете към работата и често върви с безразличие или раздразнение към нещата, които преди са ви били важни."),
        ("Трябва ли да напусна работа, за да се възстановя?", "Не непременно. Понякога помага промяна в натоварването и границите, друг път човек стига до решение за по-голяма промяна. Това решение е ваше и не е нужно да го вземате в момент на пълно изтощение."),
        ("Трябва ли да отида и на лекар?", "Ако умората е продължителна, добре е лекар да изключи физическа причина. Работата с психолог може да върви паралелно с прегледите."),
      ],
      "articles": [("/statii/priznatsi-na-pregaryane/", "5 признака, че сте на ръба на прегарянето"), ("/statii/parva-sreshta-s-psiholog/", "Какво да очаквате от първата среща с психолог")],
    },
    "en": {
      "title": "Burnout and life crises – psychologist in Sofia",
      "h1": "Help with burnout and life crises in Sofia",
      "desc": "Exhaustion that rest doesn't fix? English-speaking psychologist in Sofia for burnout and life crises. In person at Pette Kyosheta or online.",
      "intro": "I'm Adelina Staneva, a psychologist in Sofia. I help people with burnout and people going through a hard period or a big change. Sessions are in English, in Pette Kyosheta or online.",
      "faq": [
        ("How do I tell tiredness from burnout?", "Ordinary tiredness eases after sleep, a weekend or a holiday. With burnout the exhaustion returns as soon as you go back to work, often with indifference or irritation towards things that used to matter to you."),
        ("Do I have to quit my job to recover?", "Not necessarily. Sometimes a change in workload and boundaries helps, and sometimes a person decides on a bigger change. The decision is yours, and you don't have to make it while you are completely exhausted."),
        ("Should I also see a doctor?", "If the tiredness has lasted a long time, it is a good idea to have a doctor rule out a physical cause. Work with a psychologist can go alongside that."),
      ],
    },
    "related": ["trevozhnost", "lichnostno-razvitie"],
  },
  "vzaimootnosheniya": {
    "bg": {
      "title": "Проблеми във връзката и семейството – психолог в София",
      "h1": "Помощ при проблеми във връзката и семейството в София",
      "desc": "Повтарящи се конфликти, ревност или самота във връзката? Индивидуална работа с психолог в София при трудности във взаимоотношенията. И онлайн.",
      "intro": "Казвам се Аделина Станева, психолог в София. Работя индивидуално с хора, които имат проблеми във връзката, напрежение в семейството или трудности в общуването с близки. Срещите са на Петте кьошета или онлайн.",
      "faq": [
        ("Има ли смисъл да дойда сам/а, ако проблемът е във връзката?", "Да. Когато разберете как реагирате и какво ви трябва, се променя и начинът, по който общувате с другия. Работата е индивидуална и партньорът ви не е нужно да участва."),
        ("Ще ми кажете ли дали да се разделим?", "Не. Това решение е ваше. Мога да ви помогна да подредите какво чувствате, какво искате и какви са възможностите, за да решите по-спокойно."),
      ],
      "articles": [("/statii/parva-sreshta-s-psiholog/", "Какво да очаквате от първата среща с психолог")],
    },
    "en": {
      "title": "Relationship and family problems – psychologist in Sofia",
      "h1": "Help with relationship and family problems in Sofia",
      "desc": "Recurring conflicts, jealousy or loneliness in a relationship? Individual sessions in English with a psychologist in Sofia, in person or online.",
      "intro": "I'm Adelina Staneva, a psychologist in Sofia. I work individually with people who have relationship problems, tension in the family or difficulty communicating with those close to them. Sessions are in English, in Pette Kyosheta or online.",
      "faq": [
        ("Does it make sense to come alone if the problem is in the relationship?", "Yes. When you understand how you react and what you need, the way you communicate with the other person changes too. The work is individual and your partner doesn't have to take part."),
        ("Will you tell me whether we should break up?", "No. That decision is yours. I can help you sort out what you feel, what you want and what the options are, so you can decide more calmly."),
      ],
    },
    "related": ["zaguba-razdyala", "samootsenka"],
  },
  "samootsenka": {
    "bg": {
      "title": "Ниска самооценка и несигурност – психолог в София",
      "h1": "Работа с психолог при ниска самооценка и несигурност",
      "desc": "Строг вътрешен критик, перфекционизъм и страх от грешки. Работа с психолог в София за по-стабилна самооценка, на Петте кьошета и онлайн.",
      "intro": "Казвам се Аделина Станева, психолог в София. Работя с хора, на които ниската самооценка, несигурността или перфекционизмът пречат да живеят така, както искат. Срещаме се на Петте кьошета или онлайн.",
      "faq": [
        ("Може ли самооценката да се промени?", "Да, но рядко става с едно решение или с повтаряне на позитивни фрази. Промяната идва постепенно, когато забелязвате самокритичните мисли, проверявате ги и пробвате нови неща на практика."),
        ("Перфекционизмът проблем ли е?", "Високите изисквания сами по себе си не са проблем. Стават такъв, когато грешката изглежда недопустима, когато отлагате от страх или когато нищо постигнато не ви се струва достатъчно."),
      ],
      "articles": [("/statii/parva-sreshta-s-psiholog/", "Какво да очаквате от първата среща с психолог")],
    },
    "en": {
      "title": "Low self-esteem and insecurity – psychologist in Sofia",
      "h1": "Working on low self-esteem and insecurity with a psychologist",
      "desc": "A harsh inner critic, perfectionism and fear of mistakes. Work in English with a psychologist in Sofia on steadier self-esteem, in person or online.",
      "intro": "I'm Adelina Staneva, a psychologist in Sofia. I work with people whose low self-esteem, insecurity or perfectionism keeps them from living the way they want to. Sessions are in English, in Pette Kyosheta or online.",
      "faq": [
        ("Can self-esteem change?", "Yes, but rarely through a single decision or by repeating positive phrases. Change comes gradually, as you notice self-critical thoughts, check them and try new things in practice."),
        ("Is perfectionism a problem?", "High standards are not a problem in themselves. They become one when a mistake feels unacceptable, when you put things off out of fear, or when nothing you achieve feels like enough."),
      ],
    },
    "related": ["trevozhnost", "vzaimootnosheniya"],
  },
  "zaguba-razdyala": {
    "bg": {
      "title": "Загуба, раздяла и развод – психолог в София",
      "h1": "Психологическа помощ при загуба и раздяла в София",
      "desc": "Скръб след загуба на близък, раздяла или развод. Подкрепа от психолог в София, във вашето темпо. Срещи на Петте кьошета и онлайн.",
      "intro": "Казвам се Аделина Станева, психолог в София. Подкрепям хора, които преживяват загуба на близък, раздяла или развод. Срещаме се на Петте кьошета или онлайн.",
      "faq": [
        ("Колко време продължава скръбта?", "Няма срок, в който „трябва“ да сте приключили. При повечето хора болката постепенно се променя и оставя повече място за ежедневието. Ако с времето не се случва това или ви става по-трудно, има смисъл да потърсите подкрепа."),
        ("Нормално ли е да скърбя след раздяла?", "Да. Със съвместния живот си отиват и навици, планове и представа за бъдещето. Скръбта след раздяла или развод е истинска, дори когато решението е било ваше."),
      ],
      "articles": [("/statii/parva-sreshta-s-psiholog/", "Какво да очаквате от първата среща с психолог")],
    },
    "en": {
      "title": "Grief, breakup and divorce – psychologist in Sofia",
      "h1": "Support after a loss, breakup or divorce in Sofia",
      "desc": "Grief after losing someone close, a breakup or divorce. Support in English from a psychologist in Sofia, at your own pace. In person or online.",
      "intro": "I'm Adelina Staneva, a psychologist in Sofia. I support people who are living through the loss of someone close, a breakup or a divorce. Sessions are in English, in Pette Kyosheta or online.",
      "faq": [
        ("How long does grief last?", "There is no deadline by which you “should” be done. For most people the pain gradually changes and leaves more room for everyday life. If that isn't happening with time, or things are getting harder, it makes sense to look for support."),
        ("Is it normal to grieve after a breakup?", "Yes. Along with a shared life you also lose habits, plans and a picture of the future. Grief after a breakup or divorce is real, even when the decision was yours."),
      ],
    },
    "related": ["vzaimootnosheniya", "pregaryane"],
  },
  "lichnostno-razvitie": {
    "bg": {
      "title": "Личностно развитие с психолог в София и онлайн",
      "h1": "Личностно развитие с психолог в София",
      "desc": "Да опознаете себе си, да вземете важно решение или да промените навик. Личностно развитие с психолог в София, на Петте кьошета и онлайн.",
      "intro": "Казвам се Аделина Станева, психолог в София. При мен идват и хора, които не са в криза, а искат да се разберат по-добре и да променят нещо в живота си. Срещаме се на Петте кьошета или онлайн.",
      "faq": [
        ("Трябва ли да имам конкретна цел?", "Не. Много хора започват само с усещането, че искат нещо да се промени. Първите срещи помагат да стане по-ясно какво е то."),
        ("По какво се различава от разговор с приятел?", "Приятелят ви познава и има своя гледна точка към живота ви. Психологът слуша, без да взима страна, задава въпроси, които помагат да видите повтарящите се модели, и пази поверителност."),
      ],
      "articles": [("/statii/parva-sreshta-s-psiholog/", "Какво да очаквате от първата среща с психолог")],
    },
    "en": {
      "title": "Personal growth with a psychologist in Sofia or online",
      "h1": "Personal growth with a psychologist in Sofia",
      "desc": "Get to know yourself, make an important decision or change a habit. Personal growth sessions in English with a psychologist in Sofia or online.",
      "intro": "I'm Adelina Staneva, a psychologist in Sofia. I also see people who are not in crisis but want to understand themselves better and change something in their lives. Sessions are in English, in Pette Kyosheta or online.",
      "faq": [
        ("Do I need a specific goal?", "No. Many people start with just a sense that they want something to change. The first sessions help make clearer what that is."),
        ("How is it different from talking to a friend?", "A friend knows you and has their own view of your life. A psychologist listens without taking sides, asks questions that help you see repeating patterns, and keeps what you share confidential."),
      ],
    },
    "related": ["samootsenka", "pregaryane"],
  },
}
