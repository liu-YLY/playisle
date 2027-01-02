import type { Bond, StoryScene } from "../../shared/story/reader.ts";
import {
  canConclude,
  type ClosingActionId,
  type ClosingEnding,
  type ClosingState,
  investigated,
  maxActions,
  trail,
} from "./rules.ts";

export const people = [
  {
    name: "罗青",
    role: "借阅厅管理员",
    motive: "怕记错离馆时间被追责，先说沈砚 21:10 前已离馆。",
  },
  {
    name: "沈砚",
    role: "修复室修书人",
    motive: "欠外债，想把《潮汐手稿》私自带出去抵账。",
  },
  {
    name: "老顾",
    role: "夜间值班室保安",
    motive: "愿意作证，但被罗青先打过招呼后只肯照值班簿说。",
  },
  {
    name: "周岚",
    role: "编目室编目员",
    motive: "早退漏录 21:05 借阅，怕被处分，不敢直接出示编目日志。",
  },
  {
    name: "许闻",
    role: "旧书商",
    motive: "私下收购珍本怕被举报，不肯承认与沈砚谈过价。",
  },
  {
    name: "阿禾",
    role: "旧书库夜班保洁、沈砚的学徒",
    motive: "试用期怕被辞退，看见沈砚藏书也不敢开口。",
  },
] as const;

export const endingOrder: ClosingEnding[] = ["solved", "doubt"];

export const endingInfo: Record<
  ClosingEnding,
  { title: string; text: string; hint: string }
> = {
  solved: {
    title: "待修书箱的夹层",
    text: "沈砚看见修复登记条，终于不再辩解：他欠了外债，想把《潮汐手稿》带出去抵账，原以为闭馆后没人会查得这么细。\n\n天亮前，馆方在待修书箱的夹层里找到了《潮汐手稿》，案卷写下了完整的经过，并补记了当夜的借阅登记与巡查记录。",
    hint: "搜到修复室工作台里的手稿，或把人物证词、编目记录与报价便条互相印证。",
  },
  doubt: {
    title: "未归档的疑点",
    text: "闭馆铃响过，能相互印证的材料还没有凑齐。你把手里的副本和问过的话按顺序归档，在末尾写明「疑点留存」。\n\n沈砚照常锁上修复室的门离开。手稿的下落留给白天的人，至少这一夜没有人被草率地写进案卷。",
    hint: "没有凑齐相互印证的材料，也可以直接闭馆结案，把疑点留下。",
  },
};

export const endingGroups: { name: string; ids: ClosingEnding[] }[] = [
  { name: "查明真相", ids: ["solved"] },
  { name: "保留疑点", ids: ["doubt"] },
];

function concludeNote(state: ClosingState, note: string) {
  if (!canConclude(state) || state.closed) return note;
  const tip = "手里的材料已经能互相印证，可以闭馆结案。";
  return note ? `${note} ${tip}` : tip;
}

export function scene(state: ClosingState): StoryScene {
  const clock = `闭馆之后 · 行动 ${investigated(state)} / ${maxActions}`;
  if (state.closed) {
    const result = canConclude(state) ? "solved" : "doubt";
    const info = endingInfo[result];
    return {
      current: "闭馆之后 · 结案",
      title: info.title,
      text: info.text,
      note: "这一局已记入结局图鉴。重走可以回到任意一次行动之前。",
    };
  }
  const last = state.steps.at(-1);
  if (!last)
    return {
      current: clock,
      title: "闭馆之后",
      text: "晚上九点，闭馆铃响过，市立旧馆的灯一层层暗下去。第二天清晨清点时，待修复的珍本《潮汐手稿》不在函套里。\n\n昨晚闭馆前最后离开的人绕不开三个：借阅厅的管理员罗青、修复室的修书人沈砚、夜间值班室的老顾。编目室里还留着编目员周岚和来收旧书的许闻，旧书库有夜班保洁阿禾在整理待处理书堆。\n\n你手里只有两件副本：借阅登记卡副本（沈砚 21:05 借出修复材料）和修复室门禁单副本（21:20 有人刷卡进入修复室）。\n\n离天亮还有六次行动。闭馆前必须把案卷归档。",
      note: "询问、出示证物、搜查都算一次行动。同一份证物先交给谁、先问谁，都会改变后面能进的门、能听到的证词与要花掉的行动。",
    };
  if (last === "askLuo")
    return {
      current: `${clock} · 借阅厅`,
      title: "罗青：他 21:10 前就走了",
      text: "罗青把还书车推到墙边，说昨晚闭馆前沈砚来借过修复材料，签完字就走了。\n\n「沈砚？他 21:10 前就离馆了。我亲手把借阅厅的门带上，之后没见人回来。」\n\n她说话时一直没看你的眼睛。",
      note: concludeNote(
        state,
        "借阅登记卡副本上写着 21:05，门禁单却记着 21:20。",
      ),
    };
  if (last === "showCardLuo") {
    if (!state.luoAdmitted)
      return {
        current: `${clock} · 借阅厅`,
        title: "罗青没有松口",
        text: "罗青看了一眼借阅登记卡副本，又推回给你。\n\n「登记卡只能证明他 21:05 借过材料，不能证明他几点走的。」她把还书车推回原处，「等你拿到别的证词或核对记录，再来问我。」",
        note: concludeNote(state, "没有老顾的证词或周岚的核对，罗青不肯改口。"),
      };
    const confirmed = [
      state.guWitness ? "老顾看见 21:30 修复室还亮着灯" : "",
      state.zhouVerified ? "周岚核对过 21:05 的借阅记录" : "",
    ]
      .filter(Boolean)
      .join("，");
    return {
      current: `${clock} · 借阅厅`,
      title: "罗青改了口",
      text: `你把借阅登记卡副本放到她面前，又提起${confirmed}。\n\n罗青沉默了一会儿，低声说：「……我没核对离馆时间。他借了材料一直没还，我以为他早就走了。这样写，是我怕算在我头上。」`,
      note: concludeNote(
        state,
        "罗青承认没有核对沈砚的离馆时间，之前的说法作废。",
      ),
    };
  }
  if (last === "askShen") {
    if (state.gateHolder === "gu")
      return {
        current: `${clock} · 修复室门外`,
        title: "隔着修复室的门",
        text: "沈砚在门后听说是你来，又听说门禁单已经被老顾封存，只隔着门板回了一句：「等馆方授权再说。」\n\n门没有开。",
        note: concludeNote(state, "修复室进不去，也问不到昨晚的事。"),
      };
    if (state.workbench)
      return {
        current: `${clock} · 修复室`,
        title: "沈砚不再辩解",
        text: "修复登记条和《潮汐手稿》就摆在修复室桌上。沈砚看了一眼，把脸转开：「……等天亮再说吧。」",
        note: concludeNote(state, "物证在前，问话已经没有必要。"),
      };
    if (state.repairOpen)
      return {
        current: `${clock} · 修复室`,
        title: "沈砚在修复室里",
        text: "修复室的门开着，沈砚在修书架前整理工具。他只说：「门禁单上写得很清楚，我是回来修书的。别的事，等我把手上的活干完再说。」",
        note: concludeNote(state, "他承认 21:20 进过修复室，但没说手稿在哪。"),
      };
    return {
      current: `${clock} · 修复室门外`,
      title: "沈砚：21:10 前就离馆了",
      text: "修复室的门锁着。沈砚从门里应声：「我 21:10 前就离馆了，刚才只是回来拿落下的工具。灯忘了关，不稀奇。」\n\n他的说法和罗青一样。修复室的钥匙在他手里，没有他点头，你进不去。",
      note: concludeNote(
        state,
        "沈砚和罗青都咬定 21:10，门禁单上的 21:20 还没有人解释。",
      ),
    };
  }
  if (last === "showGateShen")
    return {
      current: `${clock} · 修复室`,
      title: "沈砚交出了钥匙",
      text: "你把门禁单副本递过去。沈砚盯着 21:20 那行记录看了几秒，脸上的血色慢慢退了。\n\n「……我回来拿工具。工作台你可以看，别翻我的待修书箱。」他把钥匙拍在桌上，转身让开了门。",
      note: concludeNote(state, "修复室已经可以进入和搜查。"),
    };
  if (last === "searchRepair")
    return {
      current: `${clock} · 修复室`,
      title: "待修书箱的夹层",
      text: "工作台擦得很干净，抽屉里只有裁纸刀和浆糊。你把手伸进待修书箱，在衬板下面摸到一块硬纸板——夹层里压着《潮汐手稿》的函套，里面夹着一张写有沈砚编号的修复登记条。\n\n他根本不是回来拿工具。",
      note: concludeNote(state, "物证已经找到。"),
    };
  if (last === "askGu")
    return state.guWitness
      ? {
          current: `${clock} · 夜间值班室`,
          title: "老顾：21:30 修复室还亮着灯",
          text: "老顾刚巡完一圈回来，搓着冻红的手说：「21:30 我巡到修复室，灯还亮着。沈砚在里头，把什么东西往布袋里塞。我当时没多想，他只说在加班。」\n\n「你要写进案卷，我给你作证。」",
          note: concludeNote(state, "老顾的证词和罗青的说法对不上。"),
        }
      : {
          current: `${clock} · 夜间值班室`,
          title: "老顾只翻值班簿",
          text: "老顾把值班簿推过来，封皮上还带着茶杯的温度。「罗青刚才来过电话，说昨晚的事最好照登记簿讲。」\n\n他指着一行字：「21:20 以后没人进出。别的我记不清了。」",
          note: concludeNote(state, "罗青已经先一步找过老顾，他不再多说什么。"),
        };
  if (last === "showGateGu")
    return {
      current: `${clock} · 夜间值班室`,
      title: "老顾封存了门禁单",
      text: "「按规程，门禁单得先封存，等馆方授权。」老顾把复印件装进证物袋，仔细写上日期和时间。\n\n「修复室那边我先打招呼，今晚谁也别随便进。」",
      note: concludeNote(state, "门禁单不在手里了，沈砚不会给你开修复室的门。"),
    };
  if (last === "askZhou")
    return {
      current: `${clock} · 编目室`,
      title: "周岚：没有馆长签字不能查日志",
      text: "编目室的桌上摊着借阅底稿，编目员周岚正把一摞估价单压到目录下面。\n\n「21:05 的借阅记录？没有馆长签字，我不能把编目日志拿给你看。」她朝旁边看了一眼，「许闻还在等旧书目录估价，我这里也走不开。」",
      note: concludeNote(
        state,
        "下一步：把借阅登记卡副本交给周岚核对（询问周岚之后可出示）。",
      ),
    };
  if (last === "showCardZhou")
    return {
      current: `${clock} · 编目室`,
      title: "周岚核对了 21:05",
      text: "你把借阅登记卡副本放到编目日志旁边。周岚一页页翻过底稿，指尖停在 21:05 那一行。\n\n「登记和底稿对得上。……我 21:10 左右看见罗青来借过内线电话，那时候沈砚还没把卡还回来。」",
      note: concludeNote(
        state,
        "编目日志核实了 21:05 的登记；周岚还看见罗青借过电话。",
      ),
    };
  if (last === "askXu")
    return {
      current: `${clock} · 编目室`,
      title: "许闻：我只是来收旧书的",
      text: "旧书商许闻合上皮箱，手指在箱扣上敲了两下。\n\n「我只是来收旧书的，21:10 就走了。沈砚？没印象。」他朝门口看了一眼，「等周岚核完旧书目录我就走，别耽误我做生意。」",
      note: concludeNote(
        state,
        "下一步：答应不把私下收购写进案卷换取报价便条，或者去旧书库翻待处理书堆。",
      ),
    };
  if (last === "promiseXu")
    return {
      current: `${clock} · 编目室`,
      title: "许闻交出了报价便条",
      text: "你把记录本合上：「只要你说实话，这张便条我不交给别人，也不写进案卷。」\n\n许闻盯着你看了一会儿，从内袋摸出一张薄纸：「沈砚 21:30 来问《潮汐手稿》能卖多少。我写了这个数，约他 21:40 以后交货。」",
      note: concludeNote(
        state,
        "报价便条已在你手里；把它交给别人就是违背对许闻的承诺。",
      ),
    };
  if (last === "searchOldStacks")
    return {
      current: `${clock} · 旧书库`,
      title: "待处理书堆的存根",
      text: "旧书库最里面堆着待处理的旧杂志。你翻开最上面一摞，在底下摸到一张复写纸存根：\n\n「《潮汐手稿》估价……21:40 后交货」，落款是许闻的旧书摊号。",
      note: concludeNote(state, "报价便条存根已在你手里。"),
    };
  if (last === "showNoteZhou") {
    if (state.breachedXu)
      return {
        current: `${clock} · 编目室`,
        title: "周岚登记了便条，许闻离馆",
        text: "你把报价便条交给周岚，她对照编目日志记下了时间与落款。消息很快传到编目室门口——许闻提起皮箱，头也不回地走了。\n\n「你答应过不把便条交给别人。」他走前只留下这一句。",
        note: concludeNote(
          state,
          "周岚核实了 21:05 的登记；许闻已经离馆，你先前的承诺作废。",
        ),
      };
    return {
      current: `${clock} · 编目室`,
      title: "周岚登记了便条",
      text: "你把从旧书库翻到的报价便条存根交给周岚。她对照编目日志核了一遍：「21:05 的借阅登记和存根上的日期对得上。」\n\n她把便条夹进案卷副页，写下了登记时间。",
      note: concludeNote(state, "周岚核实了 21:05 的登记；便条已交她保管。"),
    };
  }
  if (last === "askAhe")
    return {
      current: `${clock} · 旧书库`,
      title: "阿禾：我什么都没看见",
      text: "旧书库角落，夜班保洁阿禾正把抹布叠了又叠。\n\n「我、我只是来打扫的，什么都不知道。」她攥着围裙角，「我是沈师傅带的学徒，闭馆后留下来整理待修书箱，别的真没看见。」",
      note: concludeNote(
        state,
        "下一步：先答应阿禾不把她的名字写进案卷（承诺不记名），再问下去。",
      ),
    };
  return {
    current: `${clock} · 旧书库`,
    title: "阿禾说出了待修书箱",
    text: "你把记录本翻到没有名字的一页：「你说，我不把你的名字写进去。」\n\n阿禾咬了咬嘴唇，声音低下去：「21:40 沈师傅抱着布包进旧书库，把最上面那只待修书箱推走了，说要连夜推回修复室。我帮他扶过箱子——他把布包塞进了夹层。他让我别说……我都看见了。」",
    note: concludeNote(state, "阿禾的证词已记下；她要求不把名字写进案卷。"),
  };
}

export function bonds(state: ClosingState): Bond[] {
  const has = (id: ClosingActionId) => state.steps.includes(id);
  const rows: Bond[] = [];
  if (has("askLuo"))
    rows.push({
      from: "你",
      via: state.luoAdmitted ? "已改口" : "已询问",
      to: "罗青",
      detail: state.luoAdmitted
        ? "她承认没有核对离馆时间，沈砚 21:05 借了修复材料。"
        : "她说沈砚 21:10 前已经离馆，还没有松口。",
    });
  if (has("askShen") || has("showGateShen") || has("searchRepair"))
    rows.push({
      from: "你",
      via:
        state.gateHolder === "gu"
          ? "拒不开门"
          : state.workbench
            ? "已查出"
            : state.repairOpen
              ? "已开门"
              : "已询问",
      to: "沈砚",
      detail:
        state.gateHolder === "gu"
          ? "门禁单被老顾封存后，他隔着门拒绝配合。"
          : state.workbench
            ? "待修书箱夹层里藏着《潮汐手稿》和他的修复登记条。"
            : state.repairOpen
              ? "他承认 21:20 进过修复室，交出了工作台钥匙。"
              : "他说自己 21:10 前就离馆了，和罗青说法一致。",
    });
  if (has("askGu") || has("showGateGu"))
    rows.push({
      from: "你",
      via: state.guWitness
        ? "已作证"
        : has("askGu")
          ? "只给套话"
          : "已封存门禁单",
      to: "老顾",
      detail: state.guWitness
        ? "他看见 21:30 修复室亮着灯，沈砚在屋里往布袋塞东西。"
        : has("askGu")
          ? "他照值班簿说 21:20 以后没人进出，别的记不清。"
          : "他按规程封存了门禁单，并提醒修复室今晚别随便进人。",
    });
  if (has("askZhou") || has("showCardZhou") || has("showNoteZhou"))
    rows.push({
      from: "你",
      via: state.zhouVerified ? "已核对记录" : "有所顾虑",
      to: "周岚",
      detail: state.zhouVerified
        ? "她核对出 21:05 的借阅登记与底稿一致，并看见罗青借过电话。"
        : "她说没有馆长签字不能出示编目日志，要拿借阅登记卡来核对。",
    });
  if (
    has("askXu") ||
    has("promiseXu") ||
    has("showNoteZhou") ||
    has("searchOldStacks")
  )
    rows.push({
      from: "你",
      via: state.xuLeft
        ? "已离馆"
        : state.xuPromised
          ? "已承诺"
          : has("askXu")
            ? "未松口"
            : "只在存根上见过",
      to: "许闻",
      detail: state.breachedXu
        ? "你答应不把便条交给别人，却交给周岚登记，他提着皮箱离馆了。"
        : state.xuPromised
          ? "你答应不把报价便条写进案卷，他交出了沈砚问价的便条。"
          : has("askXu")
            ? "他说自己 21:10 就走了，只关心周岚何时核完旧目录。"
            : "旧书库的报价存根落款是许闻的旧书摊号。",
    });
  if (has("askAhe") || has("promiseAhe"))
    rows.push({
      from: "你",
      via: state.aheSaw ? "已作证" : "不肯开口",
      to: "阿禾",
      detail: state.aheSaw
        ? "她看见 21:40 沈砚把布包塞进待修书箱夹层，箱子随后被推回修复室，她要求不记名。"
        : "她说自己是沈砚带的学徒，什么都没看见。",
    });
  if (has("askGu") && state.luoAlerted && !state.guWitness)
    rows.push({
      from: "罗青",
      via: "内线电话",
      to: "老顾",
      detail: "老顾照值班簿说话，罗青已经先一步打过招呼。",
    });
  if (has("askZhou") || has("askXu") || has("promiseXu") || has("showNoteZhou"))
    rows.push({
      from: "周岚",
      via: "旧书估价",
      to: "许闻",
      detail: "许闻在编目室等周岚核对旧书目录，再谈收购价。",
    });
  if (has("askAhe") || has("promiseAhe"))
    rows.push({
      from: "沈砚",
      via: "师徒",
      to: "阿禾",
      detail: "阿禾是沈砚带的学徒，闭馆后留下整理待修书箱。",
    });
  return rows;
}

export function findings(state: ClosingState): string[] {
  const has = (id: ClosingActionId) => state.steps.includes(id);
  const list = [
    "借阅登记卡副本：沈砚 21:05 借出修复材料。",
    state.gateHolder === "player"
      ? "修复室门禁单副本：21:20 有人刷卡进入，副本还在你手里。"
      : state.gateHolder === "shen"
        ? "修复室门禁单副本：已交给沈砚核对。"
        : "修复室门禁单副本：已被老顾按规程封存。",
  ];
  if (state.shenAdmitted)
    list.push("沈砚承认 21:20 进入过修复室，并交出了钥匙。");
  else if (has("askShen"))
    list.push(
      state.gateHolder === "gu"
        ? "沈砚隔着门拒绝配合，只说等馆方授权。"
        : "沈砚说法：自己 21:10 前就离馆了，和罗青一致。",
    );
  if (state.workbench)
    list.push("待修书箱夹层：《潮汐手稿》的函套与沈砚的修复登记条。");
  if (state.guWitness)
    list.push("老顾证词：21:30 修复室亮灯，沈砚在屋内往布袋塞东西。");
  else if (state.luoAlerted && has("askGu"))
    list.push("老顾只肯照值班簿说：21:20 以后没人进出。");
  if (state.luoAdmitted)
    list.push("罗青改口：没有核对沈砚的离馆时间，之前记错了。");
  else if (state.luoAlerted) list.push("罗青说法：沈砚 21:10 前已经离馆。");
  if (has("askZhou"))
    list.push(
      state.zhouVerified
        ? "周岚核对：21:05 的借阅登记与编目底稿一致，并看见罗青 21:10 借过内线电话。"
        : "周岚顾虑没有馆长签字，不肯出示编目日志（可拿借阅登记卡核对）。",
    );
  if (state.offerNote)
    list.push(
      state.noteHolder === "zhou"
        ? "报价便条（许闻）：沈砚 21:30 问价《潮汐手稿》，约 21:40 后交货；便条已交周岚登记。"
        : "报价便条（许闻）：沈砚 21:30 问价《潮汐手稿》，约 21:40 后交货；便条在你手里。",
    );
  if (state.xuPromised && !state.breachedXu)
    list.push("你答应许闻不把报价便条交给别人、不写进案卷。");
  if (state.breachedXu)
    list.push("你违背了对许闻的承诺，许闻已经提着皮箱离馆。");
  if (state.aheSaw)
    list.push(
      "阿禾证词：21:40 沈砚把布包塞进待修书箱夹层，箱子推回修复室（答应不记名）。",
    );
  else if (has("askAhe")) list.push("阿禾不肯开口，只说自己是沈砚带的学徒。");
  return list;
}

export function actionLog(state: ClosingState) {
  const stops = trail(state.steps) ?? [];
  return stops.map((stop) => {
    const shown = scene(stop.after);
    return {
      title: shown.title,
      text: shown.text.split("\n\n")[0],
    };
  });
}
