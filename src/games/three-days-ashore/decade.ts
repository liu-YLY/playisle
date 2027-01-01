import { replayDecisions } from "../../shared/story/decision.ts";
import { secondPorts } from "./second.ts";
import { handovers, replayThird, type Third, thirdChoices } from "./third.ts";

export type Line = keyof typeof handovers;
export type Decade = { third: Third; line: Line; steps: string[] };
export const hours = [
  "清晨 · 旧址",
  "正午 · 故人",
  "落潮 · 末船",
  "黄昏 · 缺席的人",
  "夜里 · 回音",
];
export const farewells = {
  familyTable: "把第十三封信放回饭桌",
  rollCall: "把守岸的人也写进校史",
  returnSail: "为收工的人留一趟返船",
  doorBell: "把报平安的绳子接到家门",
  leaveBook: "把欠下的假一笔笔补完",
  lastKnot: "解开第三个结，等人来接你",
} as const;
export const decadeEndings = {
  familyTable: {
    title: "面汤还热",
    text: "你把信翻到写着「都到家了」的那一面。母亲摸出一支短铅笔，在句号下画了只碗。程栖把汤端上来，嫌她画小了。三个人围着桌子坐下，谁也没急着去摸墙上的钥匙。",
  },
  rollCall: {
    title: "第十二格的两行字",
    text: "新校史展柜里只有一张摊开的换班簿。孩子念到三点四十，左边一排读守床的人，右边一排读送人的人。念到三点五十五，两边一同合上书。往后每届学生都要值一次岸班，才领得到结业证。",
  },
  returnSail: {
    title: "末船之后还有一班",
    text: "原先的末船把客人送到家，船工却要在码头睡到天明。新班表把返程留给收缆、扫舱和熄灯的人。头一趟只坐了一个人。第二天，他带女儿来看那行没有被擦掉的船期。",
  },
  doorBell: {
    title: "最远一户的门铃",
    text: "旧铃绳剪成一段一段，系在沿堤各户的门扣上。送信人敲一下，屋里的人回一下。到冬天，学校收到一张画满门的地图。最远那一户画了两遍，第二遍添上了来接班的人。",
  },
  leaveBook: {
    title: "整整一个秋天",
    text: "你把休假簿从最后一页往前翻，每念一个名字，就有人来接走一串钥匙。船少开了一季早班。秋末合影时，过去总负责按快门的那个人第一次坐进了画面正中。",
  },
  lastKnot: {
    title: "这一次，来接你",
    text: "三点四十，你又坐在九号床边。走廊里响起两串脚步，阿满领来守床的人，小砚送回最后一班船工。三点五十五，学校的铃轻轻响了第十三下。你照旧伸手去拉绳，有人从另一头先回了一声。\n\n窗下站着母亲和程栖。母亲穿三十七码半，程栖穿三十八码，一人拎着你的一只鞋。「你问了那么多年，怎么轮到自己，就不知道等了？」\n\n你在第十三封信背后画了第三扇窗。到家时，它已经亮了。",
  },
} satisfies Record<keyof typeof farewells, { title: string; text: string }>;

const islandLife = {
  shoreDesk: "夜校的第一届学生已带完两届新人，候船室每夜都能借宿。",
  tideLine: "直达班的老月票钉满一面墙，木匠的女儿也坐这班去上工。",
  circleLine: "三把钥匙已经换过四次锁，环线仍让三处的人当天往返。",
  fogLine: "沈姨把两只保温瓶捐给了值守站。雾天总有一只留在岸上。",
  twinLine: "两本班簿的缝线换了十次，逢单换岗、逢双行船的规矩还在。",
  doorClass: "门背上的课表被孩子照着抄进课本，流动学堂走到了山后。",
  footLine: "第一张带拇指印的回执还在。步递员现在也替独居的人捎口信。",
};
const keepsakes = {
  school: {
    label: "去岬角翻开鞋袋",
    title: "两双鞋的尺码",
    text: "程栖把布袢翻过来。那个「程」字旁边，母亲又缝了一个小小的「还」。鞋早就还了，她们却每年都约好在这一天交换一双新鞋。",
    built: "旧床位的翻牌还挂在轮休站。",
    lost: "体育室的折床白天得收起来。",
    work: "程栖把护理笔记编成了图画书。",
  },
  inlet: {
    label: "去北汊看船头背面",
    title: "背面再也刻不下",
    text: "丁师傅在船头木牌的背面留了一道空白。徒弟每年添一笔，直到木头刻穿。你从缝里望出去，正好看见八尺的潮线。",
    built: "学堂的地板还留着六双脚印。",
    lost: "船棚只能趁退潮开课。",
    work: "丁师傅把望远镜送给第一位返乡任教的学生。",
  },
  pier: {
    label: "去盐埠认领退信",
    title: "给下一个来上班的人",
    text: "周姐在柜台下摸出一张没写地址的明信片。长椅上画满了人，背面却画着一个站着的孩子。你认得那两个歪结，也认得自己的字。",
    built: "候船亭的低窗又往下开了两寸。",
    lost: "赶上雨天，周姐还得把信收进旧货栈。",
    work: "周姐教会了整条街的人替邻居查退信。",
  },
};
function history({ third, line }: Decade) {
  const { second } = third;
  const [home, , teacher, practice] = second.steps;
  const [student, exit] = third.steps;
  const sites = secondPorts(second);
  const crew = sites.find((s) => s.crew)!;
  const lead = sites.find((s) => s.id === home)!;
  const debt =
    teacher === "borrowCrew" &&
    practice !== "exchange" &&
    exit !== "repayShift";
  const linked = line === "circleLine" || line === "twinLine";
  return { sites, crew, lead, student, exit, practice, debt, linked };
}
export function portraits(state: Decade, arrival = true) {
  const { lead, sites, crew, debt, practice, exit } = history(state);
  const { contract } = state.third;
  return sites.map((site) => {
    const story = keepsakes[site.id];
    const main = site.id === lead.id;
    const place =
      main && practice === "raise"
        ? "当年六个人搭的教室已经换过两次屋顶。"
        : site.rebuilt
          ? story.built
          : story.lost;
    const people = main
      ? (contract === "satchel" ? "那六只帆布包传到了下一届。" : story.work) +
        (exit === "coach"
          ? "错过团圆饭以后，每年中秋都提前一天回家。"
          : exit === "leave"
            ? "离任那天寄出的明信片还挂在墙上。"
            : "离任时收到的补休单已经泛黄。")
      : "";
    const support = site.supported
      ? "旧约上的同伴还肯来换班。"
      : site.known
        ? "当年的证词还在，约定却没能落实。"
        : "名册上没有同伴的签字。";
    return {
      title: site.person + " · " + site.place,
      text:
        place +
        people +
        support +
        (arrival && site.id === crew.id && debt
          ? "旧班组的欠假至今没有销账。"
          : ""),
    };
  });
}
function canMeet(state: Decade) {
  const { sites, linked } = history(state);
  const last = sites.find((s) => !state.steps.includes(s.id));
  return last && last.supported && (linked || last.ready);
}
function secret(state: Decade) {
  const { linked, sites } = history(state);
  return (
    linked &&
    state.steps[2] !== "homeEarly" &&
    state.steps[3] === "shareWatch" &&
    sites.filter((s) => s.supported).length >= 2
  );
}
type Option = { id: string; label: string; place: string };
export function decadeChoices(state: Decade): Option[] {
  const { steps, line } = state;
  const { sites, lead, crew, debt, linked, practice, student } = history(state);
  const n = steps.length;
  if (n < 3) {
    const visits: Option[] = sites
      .filter((s) => !steps.includes(s.id) && (n < 2 || canMeet(state)))
      .map((s) => ({
        id: s.id,
        label: keepsakes[s.id].label,
        place: s.supported
          ? linked || s.ready
            ? "旧约可接末站"
            : "暂无人值守"
          : "末船前可访",
      }));
    if (n === 2)
      visits.push({
        id: "homeEarly",
        label: "赶末船，回家陪母亲",
        place: "放下最后一站",
      });
    return visits;
  }
  if (n === 3) {
    const options: Option[] = [
      {
        id: "supper",
        label: "把自己的椅子搬回灶间",
        place: "陪母亲和程栖吃饭",
      },
    ];
    if (debt)
      options.push({
        id: "cover",
        label: "你去替" + crew.person + "补一季班",
        place: "缺席周年庆典",
      });
    if (!debt || steps.includes(crew.id))
      options.push({
        id: "shareWatch",
        label: "请学徒接过夜班簿",
        place: debt ? "连同欠假一起分摊" : "让新人轮值",
      });
    return options;
  }
  const options: Option[] = [];
  function add(id: keyof typeof farewells, place: string) {
    options.push({ id, label: farewells[id], place });
  }
  if (steps[3] === "cover") {
    add("leaveBook", crew.place);
    return options;
  }
  add("familyTable", "母亲的饭桌");
  if (steps[3] === "supper") {
    if (steps.includes("pier") || line === "doorClass" || line === "footLine")
      add("doorBell", "沿堤报平安");
    return options;
  }
  if (
    steps.includes("school") &&
    (sites.some((s) => s.id === "school" && s.rebuilt) ||
      (lead.id === "school" && practice === "raise")) &&
    student !== "yan"
  )
    add("rollCall", "阿满留校");
  if (
    steps.includes("inlet") &&
    (linked ||
      line === "tideLine" ||
      line === "fogLine" ||
      (student !== "man" && practice === "sail" && lead.sailed))
  )
    add("returnSail", "小砚领航");
  if (debt) add("leaveBook", crew.place);
  if (secret(state)) add("lastKnot", "三地回音 · 隐藏大结局");
  return options;
}
export function replayDecade(value: unknown): Decade | null {
  if (
    !value ||
    typeof value !== "object" ||
    !("third" in value) ||
    !("line" in value) ||
    typeof value.line !== "string" ||
    !Object.hasOwn(handovers, value.line) ||
    !("steps" in value) ||
    !Array.isArray(value.steps) ||
    value.steps.length > 4
  )
    return null;
  const third = replayThird(value.third);
  if (!third || !thirdChoices(third).some((item) => item.id === value.line))
    return null;
  const state: Decade = { third, line: value.line as Line, steps: [] };
  return replayDecisions(
    {
      choices: decadeChoices,
      step: (current, id) => ({ ...current, steps: [...current.steps, id] }),
    },
    state,
    value.steps,
  );
}
export function decadeLog(state: Decade) {
  const { sites, crew, debt, student } = history(state);
  const lives = portraits(state);
  return state.steps.map((id, i) => {
    if (id === "homeEarly")
      return {
        title: "少了一枚章",
        text: "船开了。母亲坐在船尾，拍拍身边的空位。你把只盖了两枚章的票给她看，她拿手指蘸着水，在第三格按了一下。",
      };
    if (id === "cover")
      return {
        title: "把庆典的白衬衣脱下来",
        text:
          crew.person +
          "拿着假条，迟迟没有动。「这么多年，连我都忘了要去哪儿。」你替人把票买到终点，又在背面写了回程的日子。",
      };
    if (id === "supper")
      return {
        title: "留给你的那把椅子",
        text: "程栖正从柜顶往下搬碗。你伸手去接，她指给你看凳子腿上新缠的布。「夜里回来就坐，拖椅子也吵不醒人了。」",
      };
    if (id === "shareWatch")
      return {
        title: "第三个结",
        text:
          (student === "pair"
            ? "阿满和小砚一人一笔"
            : student === "man"
              ? "阿满带着新生"
              : "小砚带着船工") +
          "填满了交接表。" +
          (debt
            ? crew.person + "欠下的假也分到了每一组。"
            : "值夜的人和送他们回家的人都签了字。") +
          "绳子上多了一个歪结。你摸到那行旧字：「谁来接她们？」",
      };
    const index = sites.findIndex((s) => s.id === id);
    const story = keepsakes[sites[index].id];
    return {
      title: story.title,
      text:
        story.text +
        lives[index].text +
        (i === 2 ? "老相识赶在落潮前把最后一枚章盖在你手里。" : ""),
    };
  });
}
export function decadeScene(state: Decade) {
  const n = state.steps.length;
  const { debt, crew, sites } = history(state);
  const remaining = sites.find((s) => !state.steps.includes(s.id));
  return {
    current: "十年后 · " + hours[n],
    ...(decadeLog(state).at(-1) ?? {
      title: "岁月终章",
      text:
        "交班十年后，母亲寄来一张旧船票。背面留了三格，要你把老朋友的印章带回家。随票还有一张全岛合影。你数了两次，照片里没有自己。" +
        islandLife[state.line],
    }),
    note: [
      "末船前只够走两站。海图可查哪位故人能来接你。",
      "若想走完三地，把有旧约又能接班的人留在最后。",
      !remaining
        ? ""
        : canMeet(state)
          ? "有人愿意来渡口接你，也可以直接回家。"
          : remaining?.supported
            ? "末站没有常驻人手。回溯换个次序，或在第三年保留环线、两地轮班。"
            : remaining?.place +
              "没有落实旧约。可回溯先去这里，把能接应的地点留到最后。",
      debt
        ? crew.person + "的班组仍欠一季假。到过驻地才能请学徒分摊。"
        : "今晚谁接夜班？母亲在饭桌上留了一个空位。",
      secret(state) ? "三枚章刚好围住了第三个结。" : "决定这封信最后留在哪里。",
    ][n],
  };
}
export function afterTen(state: Decade, ending: string) {
  const { student, crew, debt } = history(state);
  const settled = state.steps[3] !== "supper";
  return [
    {
      title: "阿满与小砚",
      text:
        (student === "pair"
          ? "两个人还共用一本值班簿，一人写到港，一人写离岸。"
          : student === "man"
            ? "阿满成了岸站站长，小砚把十年潮表编成一本薄书。"
            : "小砚带出三位船长，阿满的手绘门牌图印进了新船票。") +
        (ending === "lastKnot"
          ? "这一夜，他们把你的名字从当班栏挪到乘客栏。合影重拍了一次。快门由一根系在铃绳上的细线拉响，你终于坐进了长椅中间。"
          : ""),
    },
    {
      title: crew.place + " · 十年账",
      text: debt
        ? settled
          ? "最后一张欠假单终于盖上了销账章。"
          : "一家人吃了团圆饭，欠下的假仍在" + crew.person + "的抽屉里。"
        : "旧班组把轮休当成了惯例，拍照也有人轮换。",
    },
    {
      title: "群岛航记",
      text:
        islandLife[state.line] +
        (ending === "lastKnot"
          ? "从此，最后一班也得写明由谁送值班人回家。"
          : ""),
    },
    ...portraits(state, false),
  ];
}
