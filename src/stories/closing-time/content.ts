import type { Bond, StoryScene } from "../../shared/story/reader.ts";
import {
  canConclude,
  type ClosingEnding,
  type ClosingState,
  investigated,
  maxActions,
  trail,
} from "./rules.ts";

export const endingOrder: ClosingEnding[] = ["solved", "doubt"];

export const endingInfo: Record<
  ClosingEnding,
  { title: string; text: string; hint: string }
> = {
  solved: {
    title: "待修书箱的夹层",
    text: "沈砚看见修复登记条，终于不再辩解：他欠了外债，想把《潮汐手稿》带出去抵账，原以为闭馆后没人会查得这么细。\n\n天亮前，馆方在待修书箱的夹层里找到了《潮汐手稿》，案卷写下了完整的经过，并补记了当夜的借阅登记与巡查记录。",
    hint: "搜到修复室工作台里的手稿，或者先让老顾作证，再让罗青改口。",
  },
  doubt: {
    title: "未归档的疑点",
    text: "闭馆铃响过，能相互印证的材料还没有凑齐。你把手里的副本和问过的话按顺序归档，在末尾写明「疑点留存」。\n\n沈砚照常锁上修复室的门离开。手稿的下落留给白天的人，至少这一夜没有人被草率地写进案卷。",
    hint: "不查修复室、不让老顾与罗青的证词对上，也可以直接闭馆结案。",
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
      text: "晚上九点，闭馆铃响过，市立旧馆的灯一层层暗下去。第二天清晨清点时，待修复的珍本《潮汐手稿》不在函套里。\n\n昨晚闭馆前最后离开的人绕不开三个：借阅厅的管理员罗青、修复室的修书人沈砚、夜间值班室的老顾。你手里只有两件副本：借阅登记卡副本（沈砚 21:05 借出修复材料）和修复室门禁单副本（21:20 有人刷卡进入修复室）。\n\n离天亮还有四次行动。闭馆前必须把案卷归档。",
      note: "询问、出示证物、搜查都算一次行动。同一份证物先交给谁，会改变后面能进的门和能听到的证词。",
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
  if (last === "showCardLuo")
    return state.luoAdmitted
      ? {
          current: `${clock} · 借阅厅`,
          title: "罗青改了口",
          text: "你把借阅登记卡副本放到她面前，又提起老顾看见 21:30 修复室还亮着灯。\n\n罗青沉默了一会儿，低声说：「……我没核对离馆时间。他借了材料一直没还，我以为他早就走了。这样写，是我怕算在我头上。」",
          note: concludeNote(
            state,
            "罗青承认没有核对沈砚的离馆时间，之前的说法作废。",
          ),
        }
      : {
          current: `${clock} · 借阅厅`,
          title: "罗青没有松口",
          text: "罗青看了一眼借阅登记卡副本，又推回给你。\n\n「登记卡只能证明他 21:05 借过材料，不能证明他几点走的。」她把还书车推回原处，「等你拿到别的证词，再来问我。」",
          note: concludeNote(state, "没有老顾的证词，罗青不肯改口。"),
        };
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
  return {
    current: `${clock} · 夜间值班室`,
    title: "老顾封存了门禁单",
    text: "「按规程，门禁单得先封存，等馆方授权。」老顾把复印件装进证物袋，仔细写上日期和时间。\n\n「修复室那边我先打招呼，今晚谁也别随便进。」",
    note: concludeNote(state, "门禁单不在手里了，沈砚不会给你开修复室的门。"),
  };
}

export function bonds(state: ClosingState): Bond[] {
  const askedGu = state.steps.includes("askGu");
  const askedShen = state.steps.includes("askShen");
  return [
    {
      from: "你",
      via: state.luoAdmitted
        ? "已改口"
        : state.luoAlerted
          ? "已询问"
          : "未接触",
      to: "罗青",
      detail: state.luoAdmitted
        ? "她承认没有核对离馆时间，沈砚 21:05 借了修复材料。"
        : state.luoAlerted
          ? "她说沈砚 21:10 前已经离馆，还没有松口。"
          : "借阅厅的管理员，昨晚最后整理还书车的人。",
    },
    {
      from: "你",
      via:
        state.gateHolder === "gu"
          ? "拒不开门"
          : state.workbench
            ? "已查出"
            : state.repairOpen
              ? "已开门"
              : askedShen
                ? "已询问"
                : "未接触",
      to: "沈砚",
      detail:
        state.gateHolder === "gu"
          ? "门禁单被老顾封存后，他隔着门拒绝配合。"
          : state.workbench
            ? "待修书箱夹层里藏着《潮汐手稿》和他的修复登记条。"
            : state.repairOpen
              ? "他承认 21:20 进过修复室，交出了工作台钥匙。"
              : askedShen
                ? "他说自己 21:10 前就离馆了，和罗青说法一致。"
                : "修复室的修书人，门禁单上的 21:20 指向他。",
    },
    {
      from: "你",
      via: state.guWitness
        ? "已作证"
        : askedGu
          ? "不肯多谈"
          : state.gateHolder === "gu"
            ? "已封存门禁单"
            : "未接触",
      to: "老顾",
      detail: state.guWitness
        ? "他看见 21:30 修复室亮着灯，沈砚在屋里往布袋塞东西。"
        : askedGu
          ? "他照值班簿说 21:20 以后没人进出，别的记不清。"
          : state.gateHolder === "gu"
            ? "他按规程封存了门禁单，并提醒修复室今晚别随便进人。"
            : "夜间值班室的保安，21:30 前后在馆内巡夜。",
    },
  ];
}

export function findings(state: ClosingState): string[] {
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
  else if (state.steps.includes("askShen"))
    list.push(
      state.gateHolder === "gu"
        ? "沈砚隔着门拒绝配合，只说等馆方授权。"
        : "沈砚说法：自己 21:10 前就离馆了，和罗青一致。",
    );
  if (state.workbench)
    list.push("待修书箱夹层：《潮汐手稿》的函套与沈砚的修复登记条。");
  if (state.guWitness)
    list.push("老顾证词：21:30 修复室亮灯，沈砚在屋内往布袋塞东西。");
  else if (state.luoAlerted && state.steps.includes("askGu"))
    list.push("老顾只肯照值班簿说：21:20 以后没人进出。");
  if (state.luoAdmitted)
    list.push("罗青改口：没有核对沈砚的离馆时间，之前记错了。");
  else if (state.luoAlerted) list.push("罗青说法：沈砚 21:10 前已经离馆。");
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
