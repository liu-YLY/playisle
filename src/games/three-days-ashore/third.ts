import { replayDecisions } from "../../shared/story/decision.ts";
import {
  contracts,
  replaySecond,
  type Second,
  secondChoices,
  secondPorts,
} from "./second.ts";

export type Contract = keyof typeof contracts;
export type Third = { second: Second; contract: Contract; steps: string[] };
export const handovers = {
  shoreDesk: "把岸站交给学徒，开下一届夜课",
  tideLine: "签发直达班的独立值班证",
  circleLine: "让六人分三组接掌环线",
  fogLine: "把应急船的调度权交给新队",
  twinLine: "把两地的班表订成一本",
  doorClass: "把流动学堂交给六位学徒",
  footLine: "保留步递线，按户收发回执",
} as const;
export const thirdEndings = {
  shoreDesk: {
    title: "空出来的讲台",
    text: "夜课开门前，新老师把六张凳子摆成一圈。第七个人怯生生站在门口，问自己是不是来晚了。新老师把讲台拖到墙边，给他腾出一个位置。",
  },
  tideLine: {
    title: "第一班不等师傅的船",
    text: "清晨五点，汽笛照常响。老乘客习惯性地回头找那个发令的人，才看见六个年轻人已经在收缆。直达班的第一张月票，卖给了每天要过海上工的木匠。",
  },
  circleLine: {
    title: "三把钥匙各走一站",
    text: "末班船靠岸，三站各留下一对学徒。下个月起，岛民去另一头看病、寄信，当天就能回家。你终于可以在半途下船，不用陪着那串钥匙绕完一圈。",
  },
  fogLine: {
    title: "听潮滩换了声音",
    text: "沈姨第一次在自家灶前听完一整次出勤通报。她把汤分进两只保温瓶。救援船回港时，岸上的新人早把家属接进了避风棚。",
  },
  twinLine: {
    title: "两本簿子一道缝",
    text: "两地把原来各缺一人的班次错开半天。船只跑逢双的日子，逢单就有人来换岗。到了月底，两张排班表第一次都没有空格，倒多出一整页休假。",
  },
  doorClass: {
    title: "写在门背后的课表",
    text: "六位学徒分头出门，每户留下一道题。阿满教人认潮位，小砚教人读船期。到了春天，最远的六扇门都肯借给下一届当黑板。",
  },
  footLine: {
    title: "潮退以后有人敲门",
    text: "新航照暂缓一年。六人沿堤走出一条步递线，按潮水高低换道。第一张回执上有一枚湿漉漉的拇指印，旁边写着「我腿不好，头一回在自己家签收」。",
  },
} satisfies Record<keyof typeof handovers, { title: string; text: string }>;
export const shifts = [
  "立春 · 点名",
  "芒种 · 离任",
  "秋分 · 试班",
  "小雪 · 签发",
];
function roster({ second, contract }: Third) {
  const sites = secondPorts(second);
  const [home, , teacher, practice] = second.steps;
  const lead = sites.find((s) => s.id === home)!;
  const crew = sites.find((s) => s.crew)!;
  const owing = teacher === "borrowCrew" && practice !== "exchange";
  const room = lead.rebuilt || practice === "raise";
  const qualified = contract !== "satchel";
  return { lead, crew, owing, room, qualified, practice, teacher };
}
export function inheritance(state: Third) {
  const { lead, crew, owing, room, practice, teacher } = roster(state);
  return [
    {
      title: lead.place + " · " + lead.course + "班",
      text:
        (practice === "raise"
          ? "去年学徒自建的教室可以开夜课。"
          : room
            ? "首年改建的房间可以开夜课。"
            : "没有固定教室，夜课还得另找地方。") +
        (lead.sailed
          ? "原班船仍在靠岸。"
          : lead.base
            ? "这里有应急船坞。"
            : "这里没有固定冬班。"),
    },
    {
      title: crew.place + " · " + crew.person,
      text: owing
        ? "去年借来的班组已经归队，但原岗积下的假还没补。派两人回去才能如期交班。"
        : practice === "exchange"
          ? "去年两人轮过岗，能往返两地带班。"
          : teacher === "resident"
            ? "常驻班组留下两个正式岗位。"
            : teacher === "alumni"
              ? "首年春天受助的乡亲愿意替新人担保。"
              : teacher === "partner"
                ? "旧约上的师傅愿为新人联署。"
                : "短课已经结束，得靠学徒自己接班。",
    },
  ];
}
type Option = { id: string; label: string; place: string };
export function thirdChoices(state: Third): Option[] {
  const { lead, crew, owing, room, qualified, practice, teacher } =
    roster(state);
  const [student, exit, trial] = state.steps;
  const options: Option[] = [];
  if (!student) {
    options.push(
      { id: "man", label: "让阿满接岸上的钥匙", place: "照顾走不到码头的人" },
      { id: "yan", label: "让小砚接船上的值班簿", place: "争取独立出航" },
    );
    if (
      practice === "exchange" ||
      teacher === "resident" ||
      teacher === "partner" ||
      teacher === "alumni"
    )
      options.push({
        id: "pair",
        label: "让两人共同署名",
        place: practice === "exchange" ? "两地轮岗" : "有岗位或师傅担保",
      });
  } else if (!exit) {
    options.push({
      id: "coach",
      label: "请" + lead.person + "再带一季",
      place: "秋后离任 · 可补实习",
    });
    if (!owing && qualified)
      options.push({
        id: "leave",
        label: "准许" + lead.person + "即日离任",
        place: "新人独立当班",
      });
    if (owing)
      options.push({
        id: "repayShift",
        label: "拨两人回" + crew.place + "补班",
        place: crew.person + "补休 · 主站只剩四人",
      });
  } else if (!trial) {
    options.push({
      id: "walk",
      label: "沿堤找到失约的乘客",
      place: "挨户登记 · 暂缓新航照",
    });
    if (!qualified || !room)
      options.push({
        id: "visit",
        label: "带上讲义挨家查票",
        place: qualified ? "借屋上课" : "沿用邮袋班的联络册",
      });
    if (room && student !== "yan" && (qualified || exit === "coach"))
      options.push({
        id: "teach",
        label: "在教室设夜间候船点",
        place: lead.place + " · 岸站带教",
      });
    if (student !== "man" && qualified) {
      if (state.contract === "roaming" && exit !== "repayShift")
        options.push({
          id: "relay",
          label: "三站同时核对登船名单",
          place: "六人环线实习",
        });
      if (state.contract === "watchClass")
        options.push({
          id: "fog",
          label: "启用沈姨教的岸船对答",
          place: "应急队出勤",
        });
      if (
        lead.sailed &&
        state.second.winter !== "islandLoop" &&
        (practice === "sail" || exit === "coach")
      )
        options.push({
          id: "direct",
          label: "用返程直达船逐票核查",
          place: "随船实习或补课",
        });
    }
    if (
      student === "pair" &&
      practice === "exchange" &&
      (qualified || exit === "coach")
    )
      options.push({
        id: "swap",
        label: "到" + crew.place + "调出另一半票根",
        place: "两地轮岗",
      });
  } else {
    const lines: Record<string, keyof typeof handovers> = {
      visit: "doorClass",
      teach: "shoreDesk",
      relay: "circleLine",
      fog: "fogLine",
      direct: "tideLine",
      swap: "twinLine",
    };
    const line = lines[trial];
    if (line)
      options.push({ id: line, label: handovers[line], place: "沿用试班成果" });
    options.push({
      id: "footLine",
      label: handovers.footLine,
      place: "暂缓发船 · 先照看沿堤各户",
    });
  }
  return options;
}
export function replayThird(value: unknown): Third | null {
  if (
    !value ||
    typeof value !== "object" ||
    !("second" in value) ||
    !("contract" in value) ||
    typeof value.contract !== "string" ||
    !Object.hasOwn(contracts, value.contract) ||
    !("steps" in value) ||
    !Array.isArray(value.steps) ||
    value.steps.length > 3
  )
    return null;
  const second = replaySecond(value.second);
  if (
    !second ||
    !secondChoices(second).some((item) => item.id === value.contract)
  )
    return null;
  const state: Third = {
    second,
    contract: value.contract as Contract,
    steps: [],
  };
  return replayDecisions(
    {
      choices: thirdChoices,
      step: (current, id) => ({ ...current, steps: [...current.steps, id] }),
    },
    state,
    value.steps,
  );
}
export function thirdLog(state: Third) {
  const { lead, crew, owing, qualified } = roster(state);
  const notes: Record<string, { title: string; text: string }> = {
    man: {
      title: "阿满的一串空环",
      text: "阿满没急着挂钥匙。她先穿上六个铜环，每送一个人回家就拨过去一个。「船到了，人还得走完最后一段。」",
    },
    yan: {
      title: "小砚划掉了自己的名字",
      text: "小砚从学徒栏划掉自己，把名字端端正正写进当班栏。「我想试试，整条船的人都来问我，还有多久能到。」",
    },
    pair: {
      title: "一张纸上两种字迹",
      text: "阿满写下上岸的时辰，小砚补上离港的时辰。两人把值班簿横过来，决定以后谁也不能替对方签字。",
    },
    coach: {
      title: "一季的学费",
      text:
        lead.person +
        "把离任票改到秋末，亲自陪新人补足实习。车船行在票面打了个洞，错过这班，就赶不上家里的中秋饭了。",
    },
    leave: {
      title: "第一次独自开门",
      text:
        lead.person +
        "交出印章，搭早船回家。临行前想叮嘱两句，最后只说了一句：「我家的门牌，簿上写错了。」",
    },
    repayShift: {
      title: "四个人的早班",
      text:
        crew.person +
        "等到两名熟悉的学徒，终于能睡到自然醒。" +
        lead.person +
        "把钥匙交给留守的四人。三站同时派人的计划从班表上划掉了。",
    },
    visit: {
      title: "六张票夹在作业里",
      text: "学徒挨家敲门，发现六张票全夹在上周的讲义里。老人们把开船的日子认成了交作业的日子。小砚干脆在门背后画起潮汐，阿满搬来长凳，街坊都坐下听。",
    },
    walk: {
      title: "第六扇门",
      text: "沿堤走到第六户，老人正在给鞋子换底。他说赶不上早船，怕耽误别人，就托邻居把票退了。六家人却因为同一张联票，一起从名单上消失了。",
    },
    teach: {
      title: "夜里补上的六个名字",
      text: "阿满把旧课桌拼成床。六个赶不上早班的人连夜赶来，只为问一句能不能提前住一晚。天亮前，门口已经挂起一张手抄的住宿表。",
    },
    relay: {
      title: "三站都差两个人",
      text: "小砚叫各站把没来的人也念一遍。三张名单拼上，六个名字都在。原来联票只印了起点，六个人却各自去了最近的码头。",
    },
    fog: {
      title: "雾里的第六声",
      text: "船上数到五，岸上有人喊六。小砚让船原地候着，岸组在防波墙背后找到了最后一个人。他一直举着票，怕出声扰乱报数。",
    },
    direct: {
      title: "反过来读的票",
      text: "小砚翻过票根。六张早班票背面，都有半枚返程章。售票员给上夜班的人留了座，却一直没人把返程也写进班表。",
    },
    swap: {
      title: "缝得上的齿口",
      text: "阿满带回六张左联，小砚拿出六张右联。票根严丝合缝。两地各把乘客记在了对方账上，六个人等了整整一天。",
    },
  };
  const result = state.steps.map((id) => ({ ...notes[id] }));
  if (result[0])
    result[0].text +=
      lead.person +
      "递上离任单。" +
      (owing
        ? crew.place + "还欠一季补休，得先安排人手。"
        : qualified
          ? "交接章已经盖好，只差你签字。"
          : "去年的邮袋班还缺实习，想接岸站得先补课。");
  if (result[1]) result[1].text += " 秋分首班，售出六张联票，登船簿却是空的。";
  return result;
}
export function thirdScene(state: Third) {
  const { lead } = roster(state);
  return {
    current: "复航第三年 · " + shifts[state.steps.length],
    ...(thirdLog(state).at(-1) ?? {
      title: "群岛传承",
      text:
        lead.place +
        "寄来一只旧饭盒。里面有" +
        lead.person +
        "的离任单，压着两份接班申请。阿满想把候船室的灯多留一夜，小砚想独自签一次开船令。去年同桌的两个人，这回坐到了桌子两头。",
    }),
    note: [
      "翻开交班簿，查看前两年留下的条件。",
      "决定师傅哪天走，谁来补缺。",
      "试班的办法决定能接哪条线。",
      "把试班写进公约，或先把人送到家。",
    ][state.steps.length],
  };
}
export function futures(state: Third, ending: string) {
  const { lead, crew, owing } = roster(state);
  const [student, exit] = state.steps;
  return [
    {
      title: lead.person + " · 离任以后",
      text:
        exit === "coach"
          ? "秋末才赶回家。饭桌上留着一块冻过的月饼，孩子说今年可以过两次节。"
          : exit === "leave"
            ? "赶上了家里的第一顿团圆饭。寄回的明信片上，门牌已经改对了。"
            : "交班后回家了。" + crew.person + "把补休单夹在送行的花里。",
    },
    {
      title: "阿满与小砚",
      text:
        (student === "pair"
          ? "两人轮流主持交班会。"
          : student === "man"
            ? "阿满成了第一位岸站班长，小砚留下补记潮时。"
            : "小砚接管值班簿，阿满给沿岸各户编了门牌。") +
        (ending === "footLine"
          ? "后来他们把步递图画在了船票背面。"
          : ending === "doorClass"
            ? "两人把来年招生单塞进了每只邮袋。"
            : ending === "shoreDesk"
              ? "第一堂夜课教的是怎样给独行的老人留床。"
              : "他们在新班表上给下一届留了两个见习席。"),
    },
    {
      title: crew.place + " · 来年班表",
      text:
        crew.id === lead.id
          ? "新班组把离任者的名字从值班栏移到通讯录，第一次自己排完了整个春季。"
          : owing && exit !== "repayShift"
            ? crew.person + "仍有一季假没休，驻地只开半日窗口。"
            : ending === "twinLine"
              ? "两地轮值，终于有人能连休两天。"
              : ending === "circleLine"
                ? "三站同日换班，末船也能接到人。"
                : crew.person +
                  "寄来一张全员休假表，每个人都能轮到一个完整的周末。",
    },
  ];
}
