import { replayDecisions } from "../../shared/story/decision.ts";
import {
  type After,
  afterChoices,
  replayYear,
  type Winter,
  winterPorts,
  winters,
} from "./after.ts";

export type Second = { first: After; winter: Winter; steps: string[] };
export const terms = [
  "惊蛰 · 回信",
  "清明 · 找教室",
  "立夏 · 请师傅",
  "白露 · 断堤",
  "冬至 · 去留",
];
export const contracts = {
  careClass: "给护理班发常设执照",
  chartClass: "让新领航员在北汊挂牌收徒",
  stampClass: "把盐埠窗口交给第一届邮务班",
  roaming: "把三站实习写进环线班表",
  watchClass: "成立听潮滩常备救援队",
  satchel: "把课程装进邮袋，送到各户",
} as const;
export const secondEndings = {
  careClass: {
    title: "黑板上多出第三列",
    text: "程栖在「当班」「替班」后面写下「带教」。从前只有人交钥匙，今天第一次有人来领粉笔。母亲在门口等了好久，直到看见一个新人领着另一个新人，把床边的鞋尖摆好。",
  },
  chartClass: {
    title: "八尺以外的新航标",
    text: "旧桩旁边多了一根细木杆，专给学员读潮。丁师傅把望远镜留在窗台上，听见徒弟在屋外点名。念到最后一个名字，徒弟停了停，又问了一遍：「还有谁想留下来？」",
  },
  stampClass: {
    title: "寄到明年春天",
    text: "周姐把日戳拨到冬至，让六名学徒各寄一封写给明年的信。岛上第一次有了自己的退件柜。最后一封只写着「给下一个来上班的人」，当天就有人签收了。",
  },
  roaming: {
    title: "没有围墙的三站课",
    text: "第一站学换床单，第二站量潮，第三站给家里寄一张盖过三个章的作业。轮到你验票时，六个人递来六张不同的课表。末班船开走了，岛上仍有一盏教室的灯亮着。",
  },
  watchClass: {
    title: "雾号响过，全员到齐",
    text: "沈姨把出勤簿翻到新的一页。第一行是担架手，第二行是领航员，第三行专记谁留在岸上陪家属。那艘空船终于有了两班轮替的人，遇上大雾也不用挨户敲门。",
  },
  satchel: {
    title: "一人一只帆布包",
    text: "你把六套教材装进旧邮袋，约好每逢大潮交换作业。开学照里只有六只摊开的帆布包。三个月后，最远那一户寄回一张照片，包旁边多了一张自己钉的小桌子。",
  },
} satisfies Record<keyof typeof contracts, { title: string; text: string }>;

const requests = {
  school: {
    course: "护理",
    title: "程栖夹来的半截粉笔",
    ask: "把教人换班的事写进课表",
    rebuiltText: "轮休站的门后贴着一张新表，六个名字全挤在「想学」那一格。",
    missing: "程栖从体育室搬来六条矮凳。她能借到床，却借不到一整间教室。",
    graduate: "careClass",
    future: "我拿到了第一笔带教津贴。许医师说，那两张实习床以后就留在学校了。",
    away: "我还轮夜班。换班笔记压在床头，等下届学徒来拿。",
    cost: "我收回休假单，替借走的班组多守了一个秋天。",
    headStart: "春天安置过的六户人家愿意轮流接待学徒。",
  },
  inlet: {
    course: "领航",
    title: "一张折了八次的潮图",
    ask: "给学徒留一个回岛任教的位置",
    rebuiltText: "学堂的地板上还画着八尺线。丁师傅在尽头添了六双脚印。",
    missing: "船棚还没改建。丁师傅只好把图纸钉上旧渔船的舱盖。",
    graduate: "chartClass",
    future: "徒弟接过了我的教鞭。明年再量潮，我就可以坐在岸上看了。",
    away: "我把图纸寄往外港，请出海的水手逐月补记潮位。",
    cost: "北汊少了一班船工，我又得独自去守早潮。",
    headStart: "春汛前学成的两名水手答应回来代课。",
  },
  pier: {
    course: "邮务",
    title: "一张没有地址的报名表",
    ask: "让周姐收下第一批邮务学徒",
    rebuiltText:
      "六张报名表从低矮的收信窗递进来，背面都写着同一句话：「能在岛上考吗？」",
    missing:
      "周姐把旧货栈里最后一块干地方让给了六只书包。落雨时，信和人都得往里挤。",
    graduate: "stampClass",
    future: "退件柜的钥匙我交给学徒了。明年寄给我的信，记得写盐埠邮局。",
    away: "我把实习题夹进往来信袋，等下一批肯回岛的人。",
    cost: "窗口停开半季，我重新背起邮袋沿堤送信。",
    headStart: "去年首批春茶的寄件人愿意把铺面借给学生。",
  },
} as const;

export function secondPorts({ first, winter }: Second) {
  return winterPorts(first, winter).map((site) => ({
    ...site,
    ...requests[site.id],
  }));
}
function context(state: Second) {
  const sites = secondPorts(state);
  const lead = sites.find((site) => site.id === state.steps[0])!;
  const crew = sites.find((site) => site.crew)!;
  return { lead, crew };
}

type Option = { id: string; place: string; label: string; reason?: string };
export function secondChoices(state: Second): Option[] {
  const { steps, winter } = state;
  if (!steps.length)
    return secondPorts(state).map((s) => ({
      id: s.id,
      label: s.ask,
      place: s.person + " · " + s.place,
    }));
  const { lead, crew } = context(state);
  if (steps.length === 1) {
    const rooms: Option[] = [
      lead.rebuilt
        ? { id: "hall", label: "腾出去年改建的房间", place: lead.place }
        : { id: "loan", label: "借一间临时教室", place: "秋后交还" },
    ];
    if (lead.sailed)
      rooms.push({
        id: "deck",
        label: "把课桌搬上班船",
        place: "沿用去年航线",
      });
    if (lead.base)
      rooms.push({
        id: "shed",
        label: "借应急船坞上实训课",
        place: "听潮滩值守点",
      });
    return rooms;
  }
  if (steps.length === 2) {
    const teachers: Option[] = [
      { id: "self", label: "自己停薪带一期短课", place: "不设常驻师资" },
    ];
    if (lead.crew)
      teachers.push({
        id: "resident",
        label: "由驻地班组轮流带教",
        place: "常驻人员",
      });
    else
      teachers.push({
        id: "borrowCrew",
        label: "从" + crew.place + "借调班组",
        place: "原岗缺人一季",
      });
    if (lead.supported && lead.ready)
      teachers.push({
        id: "partner",
        label: "请" + lead.person + "组织本地师傅",
        place: "旧约接力",
      });
    if (lead.early)
      teachers.push({
        id: "alumni",
        label: "请首批受益者回来帮教",
        place: "春季先建",
      });
    return teachers;
  }
  if (steps.length === 3) {
    const options: Option[] = [
      { id: "pack", label: "把教材分给各户", place: "不冒险过堤" },
    ];
    if (steps[1] === "hall" && steps[2] !== "self")
      options.push({
        id: "stay",
        label: "留校加开晚课",
        place: "有固定教室和带教人",
      });
    if (steps[1] === "deck")
      options.push({
        id: "sail",
        label: "随班船分段实习",
        place: winter === "islandLoop" ? "三站可达" : "直达班",
      });
    if (steps[1] === "shed")
      options.push({ id: "drill", label: "随沈姨值守应急船", place: "听潮滩" });
    if (steps[1] === "loan" && steps[2] !== "self")
      options.push({
        id: "raise",
        label: "让师傅带学生搭新屋",
        place: "用实习期换教室",
      });
    if (steps[2] === "borrowCrew")
      options.push({
        id: "exchange",
        label: "把两名学徒送回" + crew.place + "轮岗",
        place: "主办地缩短一半实习",
      });
    return options;
  }
  const route = steps[3];
  const available: Option[] = [
    { id: "satchel", label: contracts.satchel, place: "分散授课" },
  ];
  if (
    route === "exchange" ||
    route === "stay" ||
    route === "raise" ||
    (route === "sail" && steps[2] !== "self")
  )
    available.push({
      id: lead.graduate,
      label: contracts[lead.graduate],
      place: lead.place,
    });
  if (route === "sail" && winter === "islandLoop")
    available.push({
      id: "roaming",
      label: contracts.roaming,
      place: "环线实习",
    });
  if (route === "drill")
    available.push({
      id: "watchClass",
      label: contracts.watchClass,
      place: "应急实训",
    });
  return available;
}

export function replaySecond(value: unknown): Second | null {
  if (
    !value ||
    typeof value !== "object" ||
    !("first" in value) ||
    !("winter" in value) ||
    !("steps" in value) ||
    typeof value.winter !== "string" ||
    !Object.hasOwn(winters, value.winter) ||
    !Array.isArray(value.steps) ||
    value.steps.length > 4
  )
    return null;
  const first = replayYear(value.first);
  if (
    !first ||
    first.steps.length !== 4 ||
    !afterChoices(first).some((item) => item.id === value.winter)
  )
    return null;
  const state: Second = { first, winter: value.winter as Winter, steps: [] };
  return replayDecisions(
    {
      choices: secondChoices,
      step: (current, id) => ({ ...current, steps: [...current.steps, id] }),
    },
    state,
    value.steps,
  );
}

type Note = { title: string; text: string };
export function secondLog(state: Second): Note[] {
  const { steps } = state;
  if (!steps.length) return [];
  const { lead, crew } = context(state);
  const notes: Note[] = [
    {
      title: lead.title,
      text:
        (lead.rebuilt ? lead.rebuiltText : lead.missing) +
        (lead.early ? " " + lead.headStart : "") +
        (lead.sailed
          ? " 去年的班船还在这里靠岸。"
          : lead.base
            ? " 沈姨在信角盖了应急值守章。"
            : " 这里没有固定冬班。"),
    },
  ];
  if (steps.length < 2) return notes;
  const rooms: Record<string, Note> = {
    hall: {
      title: "第一张课桌",
      text:
        "木料上还留着去年港务的编号。两张旧门板架起来，刚好够六个人围坐。" +
        lead.person +
        "把最靠窗的座位空出来，说得有人坐在这儿教。",
    },
    loan: {
      title: "钥匙只能借到秋天",
      text: "房东在门框上画了一道粉笔线。海水再涨到这里，就得把屋子腾给渔具。六个人把书包挂得比那道线高出半尺。",
    },
    deck: {
      title: "船票背面的课表",
      text:
        state.winter === "islandLoop"
          ? "周姐把三枚章排成一列。每到一站就换一位师傅，连午饭都要按潮水来安排。"
          : "直达船只停一站。船长肯让出返程时的半边甲板，条件是学徒上岸前能独立值一次班。",
    },
    shed: {
      title: "担架旁的黑板",
      text: "沈姨把黑板刷在船坞的推拉门上。每次开门出勤，一道题就分成两半。学徒得跟到岸边，才知道另一半该怎么答。",
    },
  };
  notes.push(rooms[steps[1]]);
  if (steps.length < 3) return notes;
  const teachers: Record<string, Note> = {
    self: {
      title: "你在空格里签了名",
      text: "你交回工资簿，许诺带到冬至。六个人都想知道你走后谁来教下一届。",
    },
    resident: {
      title: "轮班表上多了一栏",
      text:
        lead.person +
        "从去年留下的班组里挑出两个人，一人上课，一人顶班。第一次点名，他们叫的都是从前站在门外张望的孩子。",
    },
    borrowCrew: {
      title: "借来的一个秋天",
      text:
        crew.person +
        "把排班表递过来，指给你看上面新空出的那一列。「等他们学成，记得给" +
        crew.place +
        "留个位置。」",
    },
    partner: {
      title: "旧约里的签名",
      text:
        lead.person +
        "翻到当年签过字的那页。底下又添了三个指印。有人愿意带早班，有人只教一件事，直到六个人全都学会。",
    },
    alumni: {
      title: "第一批人回来了",
      text:
        lead.headStart +
        " 他们带来一本沾着盐的笔记，上面都是去年亲手做错过的事。",
    },
  };
  notes.push(teachers[steps[2]]);
  if (steps.length < 4) return notes;
  const storms: Record<string, Note> = {
    pack: {
      title: "堤的另一头",
      text: "旧堤封了，六份功课先送出去。一个学徒把书脊拆开，给走得最远的同伴分了一半。「冬至换回来，谁也不能落下。」",
    },
    stay: {
      title: "亮到退潮的灯",
      text:
        "风把门栓吹得直响。" +
        lead.person +
        "守在外面，六个学徒在屋里轮流带完了最后一节课。天亮时，门上已经贴出了来年的招生单。",
    },
    raise: {
      title: "把教室搭在水线以上",
      text: "退房那天，学徒们把六双磨破的手套留在了新屋檐下。少上一季实习课，换来一间明年不用归还的教室。",
    },
    sail: {
      title: "绕过断堤",
      text:
        state.winter === "islandLoop"
          ? "船沿旧环线接齐三处的人。第一本实习簿传回你手里时，六个人都能认出三地的笔迹了。"
          : "直达船带来第一批真正的客人。六个人轮流上岗，把课本上最后一道题做在了码头。",
    },
    exchange: {
      title: "这趟船捎了两位同学",
      text:
        crew.person +
        "在" +
        crew.place +
        "等到了两名学徒。两个人把回程票夹进点名册：「等旧堤修好，我们还得回来补课。」" +
        lead.place +
        "临时撤掉半张实习表，四个人挤着用一套教材。",
    },
    drill: {
      title: "第七副手套",
      text: "雾号吹响，六个人都往船上跑。沈姨没动。最小的学徒折回来，接过她手里的手套，留在岸边替家属报平安。",
    },
  };
  notes.push(storms[steps[3]]);
  return notes;
}

export function secondScene(state: Second) {
  const n = state.steps.length;
  const notes = [
    "先回一封信，决定今年教什么。可展开去年来信核对三地条件。",
    "原有校舍、班船和应急值守点决定了在哪里上课。",
    "请人带教能留下常设班。亲自带短课可以保住原驻地的人手。",
    "秋汛冲断了旧堤。换一种办法，让学徒完成实习。",
    "选定去留后，三位写信人会寄来第二年的消息。",
  ];
  return {
    current: "复航第二年 · " + terms[n],
    ...(secondLog(state).at(-1) ?? {
      title: "六份报名表",
      text: "三封来信送到后的第七天，三地各寄来一份招生名单。你把它们叠到光下，六个名字正好重合。最后一栏，六人都写了「想留在岛上」。今年只够办一个班。",
    }),
    note: notes[n],
  };
}

export function replies(state: Second, ending: string) {
  const { lead, crew } = context(state);
  return secondPorts(state).map((site) => {
    const main = lead.id === site.id;
    const lent = state.steps.includes("borrowCrew") && crew.id === site.id;
    let text: string = site.away;
    if (ending === "roaming")
      text = {
        school: "我把轮休表改成实习表，陪护也能坐环线来上课。",
        inlet: "我把潮图交给学徒，每一班都有一个新领航员跟船。",
        pier: "我开了流动邮窗。每到一站，学生先下船送信。",
      }[site.id];
    else if (main)
      text =
        ending === "watchClass"
          ? "我接下应急排班，六名学徒轮流守住" + site.place + "。"
          : ending === "satchel"
            ? "我把" +
              site.course +
              "课拆成六份寄出。第一届学徒留在各家实习，明年还得找带教人。"
            : site.future;
    else if (site.sailed)
      text = {
        school: "我给通勤的学徒留了两张床。",
        inlet: "我让学徒跟船听潮，领航课还要再等一年。",
        pier: "我用返程船捎回讲义，候船亭成了交换作业的地方。",
      }[site.id];
    else if (site.base) text = "我守着去年那盏冬灯，替实习生留了一条应急通道。";
    else if (!site.ready)
      text = {
        school: "我没等到新人。你母亲赶在断堤前来替了我一季。",
        inlet: "徒弟仍在外港。我把今年的潮图卷好，给他留了一份。",
        pier: "我借不到定班船，把招生单夹在出岛的货箱里。",
      }[site.id];
    if (main && state.steps.includes("raise"))
      text += " 新教室的钥匙留给下一届。";
    if (main && state.steps.includes("self"))
      text += " 你把停薪的日子折成了第一期学费。";
    if (main && state.steps.includes("exchange"))
      text += " 欠下的课时，我已排到了明年春天。";
    if (main && state.steps.includes("resident"))
      text += " 去年的常驻班组给两名学徒留了正式岗位。";
    if (main && state.steps.includes("alumni"))
      text += " 去年春天受过帮助的人凑出了下一届的教材费。";
    if (main && state.steps.includes("partner"))
      text += " 老师傅们把招徒名册留在了这里。";
    if (lent)
      text =
        site.cost +
        " " +
        (state.steps.includes("exchange")
          ? {
              school: "两名学徒接下晚班，我终于补休。",
              inlet: "两名学徒轮值，我把早潮交给了他们。",
              pier: "两名学徒重开窗口，我收起了沿堤送信的旧背包。",
            }[site.id]
          : ending === "satchel"
            ? "冬至，班组带着第一袋作业回来了。那一季的补休还空着。"
            : "冬至班组归队，借调期间欠下的假还没排进班表。");
    return {
      title:
        site.person +
        " · " +
        site.place +
        (lent ? " · 借调" : main ? " · 主办" : ""),
      text,
    };
  });
}
