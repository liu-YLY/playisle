import type { Bond, StoryScene } from "../../shared/story/reader.ts";
import {
  type Basis,
  basisReady,
  basisReason,
  canConclude,
  type Claim,
  type ClosingActionId,
  type ClosingEnding,
  closingPickIds,
  type ClosingState,
  ending,
  investigated,
  maxActions,
  type Scope,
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

export const claimLabels: Record<Claim, string> = {
  shen: "沈砚藏起手稿",
  xu: "许闻借收旧书收购手稿",
  luo: "罗青失职后编了离馆时间",
};

export const basisLabels: Record<Basis, string> = {
  workbench: "修复室物证",
  testimony: "证词与记录互证",
  witness: "阿禾证词与单据",
};

export const scopeLabels: Record<Scope, string> = {
  full: "全部公开",
  protect: "保护证人",
};

export const endingOrder: ClosingEnding[] = [
  "solved",
  "protected",
  "doubt",
  "misjudged",
];

export const endingInfo: Record<
  ClosingEnding,
  { title: string; text: string; hint: string }
> = {
  solved: {
    title: "待修书箱的夹层",
    text: "沈砚终于不再辩解：他欠了外债，想把《潮汐手稿》带出去抵账，原以为闭馆后没人会查得这么细。\n\n天亮前，馆方在待修书箱的夹层里找到了《潮汐手稿》，案卷写下了完整的经过，并补记了当夜的借阅登记与巡查记录。",
    hint: "在闭馆前凑齐能互相印证的证据组合，再把结论指向真正拿走手稿的人。",
  },
  protected: {
    title: "未写进案卷的名字",
    text: "你选择在公开的案卷里隐去证人与牵连者的姓名，只把结论写入归档。\n\n沈砚终于不再辩解：他欠了外债，想把《潮汐手稿》带出去抵账。天亮前，馆方在待修书箱的夹层里找到了《潮汐手稿》；公开的记录只写修复室人员藏匿待修珍本，证人与牵连者的姓名留在了不公开的附页。",
    hint: "查明真相的同时，把证人与牵连者的姓名挡在公开案卷之外。",
  },
  doubt: {
    title: "未归档的疑点",
    text: "天快亮了，能相互印证的材料还没有凑齐。你把手里的副本和问过的话按顺序归档，在末尾写明「疑点留存」。\n\n至少这一夜没有人被草率地写进案卷，剩下的事留给白天的人。",
    hint: "材料不足、或没有选定能成立的证据组合时，仍可保留疑点结案。",
  },
  misjudged: {
    title: "指错了人",
    text: "天快亮了，你把结论写给了并不该承担全部责任的人。\n\n真正的问题没有因为一纸结论解开，被写进案卷的人先替这一夜背了名字。",
    hint: "手里的材料只够说明一部分事实时，把责任写给了别人。",
  },
};

export const endingGroups: { name: string; ids: ClosingEnding[] }[] = [
  { name: "查明真相", ids: ["solved", "protected"] },
  { name: "保留疑点", ids: ["doubt"] },
  { name: "误判", ids: ["misjudged"] },
];

function concludeNote(state: ClosingState, note: string) {
  if (!canConclude(state) || state.closed || state.closing) return note;
  const tip = "手里的材料已经能互相印证，可以闭馆结案。";
  return note ? `${note} ${tip}` : tip;
}

function closingSummary(state: ClosingState) {
  const chosen = [
    `主张：${state.claim ? claimLabels[state.claim] : "未选"}`,
    `证据组合：${state.basis ? basisLabels[state.basis] : "未选"}`,
    `公开范围：${state.scope ? scopeLabels[state.scope] : "未选"}`,
  ].join("；");
  const missing = (
    [
      ["workbench", "修复室物证"],
      ["testimony", "证词与记录互证"],
      ["witness", "阿禾证词与单据"],
    ] as const
  )
    .filter(([id]) => !basisReady(state, id))
    .map(([id, label]) => `「${label}」：${basisReason(state, id)}`);
  const gaps = missing.length
    ? `\n\n还不能选用的证据组合——${missing.join("；")}。`
    : "";
  return `天快亮了。把这一夜问过的话、手里的副本和搜到的东西归成一份案卷：先写下主张，再选定证据组合，最后决定公开到什么程度。\n\n${chosen}。\n\n${
    canConclude(state)
      ? "材料已经能互相印证，但只有选中的证据组合成立、主张指向对的人，结论才站得住。"
      : "现有材料还不能互相印证：证据组合栏里的选项大多还不成立，强行归档只会留下疑点或写错人。"
  }${gaps}`;
}

function misjudgeReasons(state: ClosingState) {
  if (state.claim === "xu") {
    const parts: string[] = [];
    if (state.offerNote)
      parts.push(
        state.noteHolder === "zhou"
          ? "案卷里指向许闻的，是那张已经交给周岚登记的报价便条。便条只记着沈砚 21:25 问价、约 21:40 后交货，并没有许闻交接过手稿的字据。"
          : "案卷里指向许闻的，是那张报价便条。便条只记着沈砚 21:25 问价、约 21:40 后交货，并没有许闻交接过手稿的字据。",
      );
    else if (state.steps.includes("askXu"))
      parts.push(
        "案卷里指向许闻的，只有他在编目室说的那几句「只是来收旧书的」——那既不承认交易，也证明不了他拿过手稿。",
      );
    if (state.xuLeft)
      parts.push(
        "许闻在你把便条交给周岚之后已经提箱离馆；他留下的只是登记，不是交货记录。",
      );
    if (state.aheSaw)
      parts.push("阿禾看见的是沈砚把布包塞进待修书箱夹层，不是许闻。");
    if (state.guWitness)
      parts.push("老顾在修复室看见往布袋里塞东西的人，也是沈砚。");
    if (state.zhouVerified)
      parts.push("周岚核对的是 21:05 的借阅登记，与旧书买卖无关。");
    if (state.workbench)
      parts.push(
        "修复室工作台搜出的《潮汐手稿》与登记条都在沈砚名下，与许闻无关。",
      );
    return parts.length
      ? parts
      : ["案卷里没有一条材料指向许闻，结论却写了出去。"];
  }
  if (state.claim === "luo") {
    const parts: string[] = [];
    if (state.luoAlerted)
      parts.push(
        "案卷里指向罗青的，是她那句「沈砚 21:10 前就离馆了」，以及她向值班室借内线电话的记录。",
      );
    if (state.guWitness)
      parts.push(
        "可老顾 21:30 还看见修复室亮着灯、沈砚在屋里往布袋塞东西——罗青只是没有核对离馆时间，不是在藏手稿。",
      );
    else if (state.luoAlerted && state.steps.includes("askGu"))
      parts.push(
        "老顾只照值班簿说 21:20 以后没人进出，值班簿并不能说明手稿是谁拿的。",
      );
    if (state.zhouVerified)
      parts.push("周岚核对了 21:05 的借阅登记，罗青错在离馆记录，不在手稿。");
    if (state.workbench)
      parts.push("修复室工作台搜出的登记条写着沈砚的编号，与罗青无关。");
    if (state.aheSaw) parts.push("阿禾看见把布包塞进待修书箱的是沈砚。");
    if (state.offerNote)
      parts.push("报价便条上的问价人与落款是沈砚和许闻，没有罗青。");
    return parts.length
      ? parts
      : ["案卷里没有一条材料指向罗青，结论却写了出去。"];
  }
  return [];
}

function misjudgeOutcome(state: ClosingState) {
  return state.claim === "luo"
    ? "天亮后，罗青被停了职；手稿的下落仍要等重新清点。"
    : "天亮前，许闻的旧书摊被查问了一夜；手稿仍没在他那里找到。";
}

function doubtReason(state: ClosingState) {
  if (!state.claim)
    return "你没有写下明确的主张，只把问过的话和手里的副本按顺序归档。";
  if (state.claim === "shen") {
    if (!state.basis)
      return state.workbench
        ? "你主张沈砚藏起手稿，却没有选定证据组合，案卷里只有手稿、登记条与零散问话。"
        : "你主张沈砚藏起手稿，却没有选定能成立的证据组合，案卷里只有零散的副本与问话。";
    if (!basisReady(state, state.basis))
      return `你主张沈砚藏起手稿，选了「${basisLabels[state.basis]}」作证据组合，但这一组还不成立：${basisReason(state, state.basis)}。`;
    return "";
  }
  return `你曾想指认${claimLabels[state.claim]}，但案卷里没有任何材料能支撑这条结论。`;
}

function zhouSawCall(state: ClosingState) {
  const asked = state.steps.indexOf("askLuo");
  const verified = state.steps.indexOf("showCardZhou");
  return state.luoAlerted && asked >= 0 && verified > asked;
}

function confession(state: ClosingState) {
  const reason =
    "他欠了外债，想把《潮汐手稿》带出去抵账，原以为闭馆后没人会查得这么细。";
  if (state.workbench || state.basis === "workbench")
    return `沈砚看见修复登记条，终于不再辩解：${reason}`;
  const proof =
    state.basis === "witness"
      ? [
          state.aheSaw ? "阿禾的证词" : "",
          state.noteHolder === "zhou"
            ? "周岚登记的报价便条"
            : state.offerNote
              ? "那张写着 21:25 问价的报价便条"
              : "周岚核对过的借阅底稿",
        ]
      : [
          state.guWitness ? "老顾的证词" : "",
          state.zhouVerified ? "周岚核对过的借阅底稿" : "",
        ];
  const names = proof.filter(Boolean);
  return `面对${names.length ? names.join("和") : "摆在桌上的材料"}，沈砚终于不再辩解：${reason}`;
}

function shielded(state: ClosingState) {
  return [
    state.guWitness ? "老顾" : "",
    state.zhouVerified ? "周岚" : "",
    state.luoAdmitted ? "罗青" : "",
    state.aheSaw ? "阿禾" : "",
    state.offerNote ||
    state.xuPromised ||
    state.xuLeft ||
    state.steps.includes("askXu")
      ? "许闻"
      : "",
  ].filter(Boolean);
}

const solvedOutcome =
  "天亮前，馆方在待修书箱的夹层里找到了《潮汐手稿》，案卷写下了完整的经过，并补记了当夜的借阅登记与巡查记录。";

const doubtWorkbenchText =
  "天快亮了，手里的物证已经找到，但案卷没有选定能成立的证据组合。你把《潮汐手稿》、修复登记条和问过的话按顺序归档，在末尾写明「疑点留存」。\n\n《潮汐手稿》已经追回，这一夜却没能把谁正式写进结论；借阅登记与进出门禁的记录一并留给白天复核。";

function protectedText(state: ClosingState) {
  const names = shielded(state);
  const record = names.length
    ? `，${names.join("与")}的名字留在了不公开的附页。`
    : "，没有牵连其他人的姓名。";
  return [
    "你选择在公开的案卷里隐去证人与牵连者的姓名，只把结论写入归档。",
    `${confession(state)}\n\n天亮前，馆方在待修书箱的夹层里找到了《潮汐手稿》；公开的记录只写修复室人员藏匿待修珍本${record}`,
  ].join("\n\n");
}

function closingScene(state: ClosingState, clock: string): StoryScene {
  return {
    current: `${clock} · 结案`,
    title: "闭馆结案：写下结论",
    text: closingSummary(state),
    note: "归档前可以反复改选主张、证据组合与公开范围；缺项或选错都会按材料的实际情况落卷。",
  };
}

export function scene(state: ClosingState): StoryScene {
  const clock = `闭馆之后 · 行动 ${investigated(state)} / ${maxActions}`;
  if (state.closed) {
    const result = ending(state) ?? "doubt";
    const info = endingInfo[result];
    let text = info.text;
    if (result === "solved") text = `${confession(state)}\n\n${solvedOutcome}`;
    else if (result === "protected") text = protectedText(state);
    else if (result === "misjudged")
      text = [
        ...misjudgeReasons(state),
        info.text,
        misjudgeOutcome(state),
      ].join("\n\n");
    else if (result === "doubt") {
      const reason = doubtReason(state);
      const base = state.workbench ? doubtWorkbenchText : info.text;
      if (reason) text = [reason, base].join("\n\n");
    }
    return {
      current: "闭馆之后 · 结案",
      title: info.title,
      text,
      note: "这一局已记入结局图鉴。重走可以回到任意一次行动之前。",
    };
  }
  if (state.closing) return closingScene(state, clock);
  const last = state.steps.at(-1);
  if (!last)
    return {
      current: clock,
      title: "闭馆之后",
      text:
        "晚上九点，闭馆铃响过，市立旧馆的灯一层层暗下去。闭馆后的清点里，待修复的珍本《潮汐手稿》不在函套里。\n\n闭馆前后还在馆里的人绕不开三个：借阅厅的管理员罗青、修复室的修书人沈砚、夜间值班室的老顾。编目室里还留着编目员周岚和来收旧书的许闻，旧书库有夜班保洁阿禾在整理待处理书堆。\n\n你手里只有两件副本：借阅登记卡副本（沈砚 21:05 借出修复材料）和修复室门禁单副本（21:20 有人刷卡进入修复室）。\n\n离天亮还有六次行动。天亮前必须把案卷归档。" +
        (state.second
          ? "\n\n第二次调查：你记得上一轮闭馆前后的时间线，也知道哪里容易走错。但记忆只是推断，不能当证据——这一局仍要重新取证，结案时照旧要选主张、证据组合与公开范围。"
          : ""),
      note: state.second
        ? "二周目：值班室多了一条可调阅的线索；无论记得多少，能否查明真相仍取决于这一局拿到的证据。"
        : "询问、出示证物、搜查、许诺都算一次行动，顶部行动数是已用次数。门禁单只有一份，交出后不能转交；先给谁、先问谁，都会改变后面能进的门、能听到的证词与要花掉的行动。暂时办不到的行动及原因见下方折叠栏。",
    };
  if (last === "askLuo")
    return {
      current: `${clock} · 借阅厅`,
      title: "罗青：他 21:10 前就走了",
      text: "罗青把还书车推到墙边，说闭馆前沈砚来借过修复材料，签完字就走了。\n\n「沈砚？他 21:10 前就离馆了。我亲手把借阅厅的门带上，之后没见人回来。」\n\n她说话时一直没看你的眼睛。",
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
        note: concludeNote(
          state,
          "罗青没有松口。拿到老顾的证词或周岚的核对后，可以再来出示。",
        ),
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
        note: concludeNote(state, "修复室进不去，也问不到手稿的下落。"),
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
      text:
        "修复室的门锁着。沈砚从门里应声：「我 21:10 前就离馆了，刚才只是回来拿落下的工具。灯忘了关，不稀奇。」\n\n" +
        (state.luoAlerted ? "他的说法和罗青一样。" : "") +
        "修复室的钥匙在他手里，没有他点头，你进不去。",
      note: concludeNote(
        state,
        state.luoAlerted
          ? "沈砚和罗青都咬定 21:10，门禁单上的 21:20 还没有人解释。"
          : "沈砚咬定自己 21:10 前就离馆了，门禁单上的 21:20 还没有人解释。",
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
      text: "工作台擦得很干净，抽屉里只有裁纸刀和浆糊。你把手伸进待修书箱，在衬板下面摸到一块硬纸板——夹层里压着《潮汐手稿》，书页间夹着一张写有沈砚编号的修复登记条。\n\n他根本不是回来拿工具。",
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
          text: "老顾把值班簿推过来，封皮上还带着茶杯的温度。「罗青刚才来过电话，说要是有人来查，就照值班簿讲。」\n\n他指着一行字：「21:20 以后没人进出。别的我记不清了。」",
          note: concludeNote(state, "罗青已经先一步找过老顾，他不再多说什么。"),
        };
  if (last === "showGateGu")
    return {
      current: `${clock} · 夜间值班室`,
      title: "老顾封存了门禁单",
      text: "「按规程，门禁单得先封存，等馆方授权。」老顾把复印件装进证物袋，仔细写上日期和时间。\n\n「修复室那边我先打招呼，今晚谁也别随便进。」",
      note: concludeNote(state, "门禁单不在手里了，沈砚不会给你开修复室的门。"),
    };
  if (last === "readLedger")
    return {
      current: `${clock} · 夜间值班室`,
      title: "值班室的催款信",
      text: "值班室的信件格里压着三封没拆的催款信，收信人都是沈砚，最后期限写着闭馆次日。\n\n债主催得这样紧，他需要一笔能立刻到手的大钱。",
      note: concludeNote(state, "催款信是动机，不是手稿下落的物证。"),
    };
  if (last === "askZhou")
    return {
      current: `${clock} · 编目室`,
      title: "周岚：编目日志不能随便翻",
      text: "编目室的桌上摊着借阅底稿，编目员周岚正把一摞估价单压到目录下面。\n\n「21:05 的借阅记录？编目日志不能随便翻。你要是有借阅登记卡副本，拿来我对照底稿核一下，别的我可不查。」她朝旁边看了一眼，「许闻还在等旧书目录估价，我这里也走不开。」",
      note: concludeNote(
        state,
        "下一步：把借阅登记卡副本交给周岚核对（询问周岚之后可出示）。",
      ),
    };
  if (last === "showCardZhou") {
    const call = zhouSawCall(state)
      ? "刚才我还看见罗青来借内线电话，说打给值班室。"
      : "";
    return {
      current: `${clock} · 编目室`,
      title: "周岚核对了 21:05",
      text: `你把借阅登记卡副本放到编目日志旁边。周岚一页页翻过底稿，指尖停在 21:05 那一行。\n\n「登记和底稿对得上。他 21:05 借走修复材料，底稿上没有退回的记录。${call}」`,
      note: concludeNote(
        state,
        call
          ? "编目日志核实了 21:05 的登记；周岚还看见罗青刚才借过内线电话。"
          : "编目日志核实了 21:05 的登记。",
      ),
    };
  }
  if (last === "askXu")
    return {
      current: `${clock} · 编目室`,
      title: "许闻：我只是来收旧书的",
      text: "旧书商许闻合上皮箱，手指在箱扣上敲了两下。\n\n「我只是来收旧书的。沈砚？没印象。」他朝门口看了一眼，「等周岚核完旧书目录我就走，别耽误我做生意。」",
      note: concludeNote(
        state,
        state.offerNote
          ? "报价便条已经在你手里，不必再答应许闻。"
          : "下一步：答应许闻不公开报价便条，或者去旧书库翻待处理书堆。",
      ),
    };
  if (last === "promiseXu")
    return {
      current: `${clock} · 编目室`,
      title: "许闻交出了报价便条",
      text: "你把记录本合上：「只要你说实话，你写的东西我不交给别人，也不写进案卷。」\n\n许闻盯着你看了一会儿，从内袋摸出一张薄纸：「沈砚 21:25 来问《潮汐手稿》能卖多少。我写了这个数，约他 21:40 以后交货。」",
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
        "下一步：先答应阿禾不把她的名字写进案卷（承诺不记名），她才会开口。",
      ),
    };
  return {
    current: `${clock} · 旧书库`,
    title: "阿禾说出了待修书箱",
    text: "你把记录本翻到没有名字的一页：「你说，我不把你的名字写进去。」\n\n阿禾咬了咬嘴唇，声音低下去：「21:40 沈师傅抱着布包进旧书库，把最上面那只待修书箱推走了，说要连夜推回修复室。我帮他把箱子扶到修复室门口，亲眼看见他把布包塞进了夹层。他让我别说……我都看见了。」",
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
              ? "他看见 21:20 的门禁记录，交出了工作台钥匙。"
              : state.luoAlerted
                ? "他说自己 21:10 前就离馆了，和罗青说法一致。"
                : "他说自己 21:10 前就离馆了。",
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
        ? zhouSawCall(state)
          ? "她核对出 21:05 的借阅登记与底稿一致，并看见罗青刚才借过内线电话。"
          : "她核对出 21:05 的借阅登记与底稿一致。"
        : "她说编目日志不能随便翻，要拿借阅登记卡副本来核对。",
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
            ? "他说自己只是来收旧书的，对沈砚没印象，只关心周岚何时核完旧目录。"
            : "旧书库的报价存根落款是许闻的旧书摊号。",
    });
  if (has("askAhe") || has("promiseAhe"))
    rows.push({
      from: "你",
      via: state.aheSaw ? "已作证" : "不肯开口",
      to: "阿禾",
      detail: state.aheSaw
        ? "她帮沈砚把待修书箱推到修复室，看见 21:40 他把布包塞进夹层，要求不记名。"
        : "她说自己是沈砚带的学徒，什么都没看见。",
    });
  if (has("readLedger"))
    rows.push({
      from: "你",
      via: "已调阅",
      to: "沈砚",
      detail: "值班室三封催款信都写着沈砚的名字，最后期限是闭馆次日。",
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

export type Dossier = {
  facts: string[];
  statements: string[];
  inferences: string[];
};

export function dossier(state: ClosingState): Dossier {
  const has = (id: ClosingActionId) => state.steps.includes(id);
  const facts = [
    "借阅登记卡副本：沈砚 21:05 借出修复材料。",
    state.gateHolder === "player"
      ? "修复室门禁单副本：21:20 有人刷卡进入，副本还在你手里。"
      : state.gateHolder === "shen"
        ? "修复室门禁单副本：已交给沈砚核对。"
        : "修复室门禁单副本：已被老顾按规程封存。",
  ];
  if (state.debtSeen)
    facts.push("值班室催款信：三封都写着沈砚的名字，最后期限是闭馆次日。");
  if (state.workbench)
    facts.push("待修书箱夹层：《潮汐手稿》与沈砚的修复登记条。");
  if (state.offerNote)
    facts.push(
      state.noteHolder === "zhou"
        ? "报价便条（许闻）：沈砚 21:25 问价《潮汐手稿》，约 21:40 后交货；便条已交周岚登记。"
        : "报价便条（许闻）：沈砚 21:25 问价《潮汐手稿》，约 21:40 后交货；便条在你手里。",
    );
  const statements: string[] = [];
  if (state.shenAdmitted)
    statements.push("沈砚看见 21:20 的门禁记录，交出工作台钥匙。");
  if (state.workbench && has("askShen"))
    statements.push("沈砚面对物证只说：「……等天亮再说吧。」");
  else if (has("askShen")) {
    if (state.gateHolder === "gu")
      statements.push("沈砚隔着门拒绝配合，只说等馆方授权。");
    else if (state.shenAdmitted)
      statements.push("沈砚只说自己是回来修书的，别的事不肯多谈。");
    else
      statements.push(
        state.luoAlerted
          ? "沈砚说法：自己 21:10 前就离馆了，和罗青一致。"
          : "沈砚说法：自己 21:10 前就离馆了。",
      );
  }
  if (state.guWitness)
    statements.push("老顾证词：21:30 修复室亮灯，沈砚在屋内往布袋塞东西。");
  else if (state.luoAlerted && has("askGu"))
    statements.push("老顾只肯照值班簿说：21:20 以后没人进出。");
  if (state.luoAdmitted)
    statements.push("罗青改口：没有核对沈砚的离馆时间，之前记错了。");
  else if (state.luoAlerted)
    statements.push("罗青说法：沈砚 21:10 前已经离馆。");
  if (has("askZhou"))
    statements.push(
      state.zhouVerified
        ? zhouSawCall(state)
          ? "周岚核对：21:05 的借阅登记与编目底稿一致，并看见罗青来借过内线电话。"
          : "周岚核对：21:05 的借阅登记与编目底稿一致。"
        : "周岚说编目日志不能随便翻，要拿借阅登记卡副本核对。",
    );
  if (has("askXu"))
    statements.push(
      "许闻说法：只是来收旧书的，对沈砚没印象，只关心周岚何时核完旧目录。",
    );
  if (state.xuPromised && !state.breachedXu)
    statements.push("你答应许闻不把报价便条交给别人、不写进案卷。");
  if (state.breachedXu)
    statements.push("你违背了对许闻的承诺，许闻已经提着皮箱离馆。");
  if (state.aheSaw)
    statements.push(
      "阿禾证词：21:40 沈砚把布包塞进待修书箱夹层，箱子推回修复室（答应不记名）。",
    );
  else if (has("askAhe"))
    statements.push("阿禾不肯开口，只说自己是沈砚带的学徒。");
  const inferences = [
    canConclude(state)
      ? "推断：手里的材料能互相印证，可以在结案时指向沈砚。"
      : "推断：手里的材料还不能互相印证。",
  ];
  if (state.second && !state.debtSeen)
    inferences.push("推断：第二次调查可以先查沈砚的往来信件（夜间值班室）。");
  if (state.debtSeen)
    inferences.push("推断：沈砚名下外债次日到期，有把珍本带出去抵债的动机。");
  if (state.offerNote && !state.aheSaw && !state.workbench)
    inferences.push("推断：报价便条只能说明沈砚问过价，不能证明谁拿到了手稿。");
  if (state.luoAlerted && has("askGu") && !state.guWitness)
    inferences.push(
      "推断：罗青先给老顾打过电话，老顾只照值班簿说，套话不能当 21:30 的证词。",
    );
  if (state.xuLeft)
    inferences.push("推断：许闻已经离馆，便条的去向只能按登记记录。");
  return { facts, statements, inferences };
}

export function findings(state: ClosingState): string[] {
  const { facts, statements } = dossier(state);
  return [...facts, ...statements];
}

export function actionLog(state: ClosingState) {
  const picks = new Set<string>(closingPickIds);
  const stops = (trail(state.steps, state.second) ?? []).filter(
    (stop) => !picks.has(stop.choice.id),
  );
  return stops.map((stop) => {
    const shown = scene(stop.after);
    return {
      title: shown.title,
      text: shown.text.split("\n\n")[0],
    };
  });
}
