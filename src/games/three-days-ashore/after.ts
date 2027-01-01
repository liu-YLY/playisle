import { replayDecisions } from "../../shared/story/decision.ts";
import { type Witness, witnesses } from "./finale.ts";

export const promises = [
  "respite",
  "essential",
  "tandem",
  "crossing",
  "returnPost",
  "accountable",
  "mutual",
  "duet",
  "watch",
] as const;
export type Legacy = Witness | (typeof promises)[number];
const ports = {
  school: {
    place: "岬角学校",
    person: "程栖",
    project: "把旧教室改成接夜班的轮休站",
    assignment: "请新班组驻校，接替程栖",
    voice: "nightShift",
    deeds: ["respite", "essential"],
    pledge: "轮休室或常备医疗航班",
    ally: "许医师带护士轮值",
    ending: "nightSchool",
  },
  inlet: {
    place: "北汊",
    person: "丁师傅",
    project: "把旧船棚改成领航学堂",
    assignment: "把新班组交给领航学徒",
    voice: "apprentice",
    deeds: ["tandem", "crossing"],
    pledge: "双船复测或北汊领航班",
    ally: "徒弟带同班船工回来",
    ending: "newPilot",
  },
  pier: {
    place: "盐埠",
    person: "周姐",
    project: "在候船亭里设收信窗口",
    assignment: "让新班组接下邮袋和回执",
    voice: "receipt",
    deeds: ["returnPost", "accountable"],
    pledge: "岛际邮班或联合复核",
    ally: "两岸收件人合办邮局",
    ending: "islandPost",
  },
} as const;
const portIds = Object.keys(ports) as (keyof typeof ports)[];
export const winters = {
  nightSchool: "让冬船每晚停在学校",
  newPilot: "把冬船交给北汊的新领航员",
  islandPost: "让冬船沿着邮路接送岛民",
  islandLoop: "三处轮班，共用一条冬季环线",
  reserveBoat: "把冬船留作听潮滩的应急船",
} as const;
export type Winter = keyof typeof winters;
export const outcomes = {
  nightSchool: {
    title: "程栖第一次睡过站",
    text: "夜船靠岸时，程栖还枕着围巾睡觉。当班的人替她把门口的翻牌拨到「请勿叫醒」。母亲领你走了两站路，回家时，面汤还热。",
  },
  newPilot: {
    title: "第二个名字写在船头",
    text: "徒弟头一回独自把冬船领过北汊。靠岸时他没喊师傅，只把距离报了两遍。丁师傅摘下老花镜，把船头那块只刻着自己名字的木牌翻到背面，递过去一支笔。",
  },
  islandPost: {
    title: "邮戳落在船票旁",
    text: "周姐把第一只空邮袋挂在船尾。邮路上的孩子从此坐这班船上学，放学时替邻居捎信。你收到一张没有地址的明信片，上面画着一张终于坐满人的长椅。",
  },
  reserveBoat: {
    title: "雾里亮着一盏空船灯",
    text: "冬船不售票，担架旁边始终留着一个陪护座。沈姨给你送来一本空白潮册。第一天、第二天，都没人出船。第三天夜里，你听见滩头的雾号，船工已经把跳板架好了。",
  },
  islandLoop: {
    title: "一张能绕回家的票",
    text: "学校交出钥匙，北汊换了领航员，盐埠递上当天最后一封信。票根上盖了三枚章。母亲把票塞给你，自己跟程栖坐到了船尾。「今天咱们坐一整圈，谁也不接班。」",
  },
} satisfies Record<Winter, { title: string; text: string }>;
export type After = { legacy: Legacy[]; steps: string[] };
export const seasons = [
  "春分 · 第一处",
  "入夏 · 第二处",
  "白露 · 派驻",
  "初霜 · 冬班",
  "除夕 · 交班",
];
export function districts({ legacy, steps }: After) {
  const network = legacy.includes("duet") || legacy.includes("mutual");
  return portIds.map((id) => {
    const site = ports[id];
    const known = legacy.includes(site.voice);
    const deed = site.deeds.find((id) => legacy.includes(id));
    const supported = known && !!deed;
    const rebuilt = steps.includes(id);
    const crew = steps.includes("staff-" + id);
    const local = supported && (rebuilt || network);
    const ready = crew || local;
    const status = crew
      ? "新班组驻守"
      : local
        ? rebuilt
          ? site.ally
          : "两岸接力，借用旧址轮班"
        : rebuilt
          ? "已修好，缺常驻人手"
          : "未改建";
    const pact = deed
      ? {
          respite: "轮休室",
          essential: "常备医疗航班",
          tandem: "双船复测",
          crossing: "北汊领航班",
          returnPost: "岛际邮班",
          accountable: "联合复核",
        }[deed]
      : "";
    const why = !known
      ? "还没请" + site.person + "出面作证"
      : !deed
        ? "曾经作证，尚缺" + site.pledge
        : "曾经作证，已落实" +
          pact +
          (rebuilt || network ? "" : "。改建或借址后可独立轮班");
    return { id, ...site, known, supported, rebuilt, crew, ready, status, why };
  });
}

export function afterChoices(state: After) {
  const n = state.steps.length;
  const sites = districts(state);
  if (n < 2)
    return sites
      .filter((site) => !site.rebuilt)
      .map((site) => ({ id: site.id, place: site.place, label: site.project }));
  if (n === 2)
    return sites
      .filter((site) => site.rebuilt)
      .map((site) => ({
        id: "staff-" + site.id,
        place: site.status,
        label: site.assignment,
      }));
  if (n === 3) {
    const staffed = sites.filter((site) => site.ready);
    const actions: { id: string; place: string; label: string }[] = staffed.map(
      (site) => ({
        id: "lamp-" + site.id,
        place: site.place,
        label: "把冬灯留给" + site.person,
      }),
    );
    if (staffed.length === 3)
      actions.push({
        id: "chainLights",
        place: "三岛接力",
        label: "拆开灯架，三处轮流接灯",
      });
    return actions;
  }
  const chain = state.steps.includes("chainLights");
  return [
    ...(state.legacy.includes("watch")
      ? [
          {
            id: "reserveBoat",
            place: "沈姨的预警轮值表",
            label: winters.reserveBoat,
          },
        ]
      : []),
    ...sites
      .filter(
        (site) =>
          site.ready && (chain || state.steps.includes("lamp-" + site.id)),
      )
      .map((site) => ({
        id: site.ending,
        label: winters[site.ending],
        place: "固定停靠",
      })),
    ...(chain
      ? [{ id: "islandLoop", label: winters.islandLoop, place: "三站轮换" }]
      : []),
  ];
}

const projects = {
  school: [
    "九号床搬到窗边",
    "程栖把那双拖鞋放上窗台晾晒。旧教室的黑板还在，她用粉笔划了两列，左边写当班的人，右边写谁来替。",
  ],
  inlet: [
    "学徒的第一堂课",
    "丁师傅让徒弟把那八尺画在地板上。上课的孩子站成两排，头一回看清雾里错过一根桩会差多远。",
  ],
  pier: [
    "一扇够得着的窗",
    "周姐坚持把窗台锯低一掌。「以前我把信从玻璃底下塞过去，他们得踮着脚才看得到回执。」",
  ],
};
const dispatch = {
  school: [
    "程栖交出钥匙",
    "钥匙从腰带上解下来，露出一小截没晒黑的布。程栖问新班组，自己明天能不能只来吃早饭。",
  ],
  inlet: [
    "一条绳分成三份",
    "丁师傅剪开练习绳，给每个新人发了一截。徒弟开始教人打结，老船工坐在最后一排听。",
  ],
  pier: [
    "周姐下了船",
    "新人把邮袋接过去。周姐在岸上走了半条街，才想起来今天不用亲自送完每一封信。",
  ],
};

export function replayYear(value: unknown): After | null {
  if (
    !value ||
    typeof value !== "object" ||
    !("legacy" in value) ||
    !("steps" in value) ||
    !Array.isArray(value.legacy) ||
    !Array.isArray(value.steps) ||
    value.steps.length > 4
  )
    return null;
  const { legacy } = value;
  if (
    new Set(legacy).size !== legacy.length ||
    !legacy.every((item) => [...promises, ...witnesses].includes(item))
  )
    return null;
  const year: After = { legacy, steps: [] };
  return replayDecisions(
    {
      choices: afterChoices,
      step: (current, id) => ({ ...current, steps: [...current.steps, id] }),
    },
    year,
    value.steps,
  );
}

export function yearLog(state: After) {
  return state.steps.map((step, index) => {
    const site = districts({
      legacy: state.legacy,
      steps: state.steps.slice(0, index + 1),
    }).find((item) => step === item.id || step.endsWith("-" + item.id));
    if (index < 2 && site) {
      const [title, text] = projects[site.id];
      return {
        title,
        text:
          text +
          (site.supported
            ? " 旧约还在，" + site.ally + "。"
            : site.known
              ? " 老朋友来帮忙钉完最后一块木板，常驻的人还得另找。"
              : " 轮值表还没有人签。"),
      };
    }
    if (index === 2 && site) {
      const [title, text] = dispatch[site.id];
      return { title, text };
    }
    if (!site)
      return {
        title: "一盏灯分三段路",
        text: "三处都找到了接灯的人。沈姨把每一段交接的时刻抄在灯罩上。哪一班迟了，下一处就得等。你可以试行环线，也可以给其中一处留下固定的靠岸时间。",
      };
    return {
      title: site.place + "的第一场霜",
      text:
        "水线边结了薄冰。" +
        site.person +
        "接住唯一一盏冬灯，往回走了几步，又转身问你：「其他地方的人，明春还等得到船吗？」",
    };
  });
}

export function afterScene(state: After) {
  const n = state.steps.length;
  const active = districts(state).filter((site) => site.ready);
  const notes = [
    "只能改建两处。展开「复航名册」查看谁愿意接班。",
    "还剩一处改建名额。先修的地方能多用一个春季。",
    "只有一支新班组，可派往已改建的一处。有旧约的故人也能安排常驻人手。",
    "能接冬灯的地方有" +
      active.map((site) => site.place).join("、") +
      "。" +
      (active.length === 3
        ? "三处可接力。"
        : "三处都有常驻人手，才能轮流接灯。"),
    state.legacy.includes("watch")
      ? "也可按沈姨的预警表留船救急。接灯处负责应急，三地都不设固定冬班。"
      : "签下班表后，查看三地来信。",
  ];
  return {
    current: "后日谈 · " + seasons[n],
    ...(yearLog(state).at(-1) ?? {
      title: "两扇窗亮过以后",
      text: "复航的第一年，母亲把两个线结缝在新班表上。港里只批了两船木料、一支常驻班组和一盏冬灯。程栖、丁师傅和周姐各寄来一封信。",
    }),
    note: notes[n],
  };
}

const letters = {
  school: {
    partners:
      "许医师把轮休表交给第一批领薪的护工。你妈今天来接我赶集，咱俩都没带钥匙。",
    direct: "我把晚班交给新人，改上早班。冬船送来的陪护总算有了落脚处。",
    staffed: "我白天守茶炉。夜里没了班船，你妈每周走一次旧堤，来陪我吃碗面。",
    seasonal: "轮休室只开到入秋。我把被子晒干装箱，又把钥匙挂回腰间。",
    closed: "我还在体育室拼床。你妈送来两双干鞋，让我把鞋尖朝外摆好。",
    first: "春天先接住了六户陪护。",
    extra: "有了两班人，夜班之后人人都能休一天。",
    borrow: "借来的体育室周五得腾出来。",
    emergency: "担架队住进了值班室。",
  },
  inlet: {
    partners: "我正式退到岸上了。徒弟带出第二班领航员，北汊冬天也能接学生了。",
    direct: "我跟船复核了整个冬天，昨晚头一回敢让他一个人靠岸。",
    staffed: "徒弟留下来教识图，冬天只在港内练习。我每月给他寄一张潮图。",
    seasonal: "学堂在第一场霜后停课。徒弟去外港找活，他的座位我还留着。",
    closed: "徒弟跟着货船去了外海。北汊那根桩还得我盯着，一起雾就等。",
    first: "春汛前多教出两名水手。",
    extra: "新班组轮换上船，我终于有空回家过年。",
    borrow: "借来的旧渔船上，孩子们得站着听课。",
    emergency: "徒弟成了第一位救急领航员。",
  },
  pier: {
    partners:
      "我把航班交给年轻船长，自己当了邮局的第一位局长。退信当天就能查到去处。",
    direct: "我每周跟冬船送一次信。新人守窗口，再没人需要把一封信买成一张票。",
    staffed: "我带人沿堤步行送信。冬天的回执慢两天，却再没断过。",
    seasonal: "我贴了张春季再开的纸条。四只防潮桶，刚好装完这个冬天的信。",
    closed: "我还得四处借船。候船亭里多了一只木箱，谁出岛谁捎上几封。",
    first: "第一批春茶按时寄出了岛。",
    extra: "多出来的两双手，把积压的退信挨家送完了。",
    borrow: "邮局借了旧货栈一角，落雨就得收摊。",
    emergency: "电台接到求助，我就去码头点灯。",
  },
};
export function winterPorts(state: After, ending: string) {
  return districts(state).map((site) => {
    const sailed = ending === "islandLoop" || site.ending === ending;
    const base =
      ending === "reserveBoat" &&
      (state.steps.includes("chainLights") ||
        state.steps.includes("lamp-" + site.id));
    return { ...site, sailed, base, early: state.steps[0] === site.id };
  });
}

export function yearEnd(state: After, ending: string) {
  return winterPorts(state, ending).map((site) => {
    const { sailed, base } = site;
    const letter = letters[site.id];
    const fate = sailed
      ? site.supported
        ? letter.partners
        : letter.direct
      : site.ready
        ? letter.staffed
        : site.rebuilt
          ? letter.seasonal
          : letter.closed;
    const status = sailed
      ? ending === "islandLoop"
        ? "轮班靠岸"
        : "冬船直达"
      : base
        ? "应急值守"
        : site.ready
          ? "留人值守"
          : site.rebuilt
            ? "季节开放"
            : "沿用旧址";
    return {
      title: site.person + " · " + site.place + " · " + status,
      text:
        (site.early ? letter.first : "") +
        fate +
        (!site.rebuilt && site.ready ? letter.borrow : "") +
        (site.crew && site.supported ? letter.extra : "") +
        (base ? letter.emergency : ""),
    };
  });
}
