import {
  advanceDecision,
  type Decision,
  type DecisionRules,
  replayDecisions,
} from "../../shared/story/decision.ts";
import {
  type Decade,
  decadeChoices,
  farewells,
  type Line,
  replayDecade,
} from "./decade.ts";
import {
  type Contract,
  handovers,
  replayThird,
  type Third,
  thirdChoices,
} from "./third.ts";
import {
  isLead,
  isLink,
  type Lead,
  type Link,
  type Outing,
  outingLock,
  outings,
  type Plan,
  planLock,
  plans,
  replay,
  watches,
} from "./rules.ts";

import {
  type Finale,
  lastWords,
  letterChoices,
  type Memory,
  replayLetter,
} from "./finale.ts";

import { seal, weaveChoices } from "./weave.ts";
import {
  type After,
  afterChoices,
  type Legacy,
  replayYear,
  type Winter,
  winters,
} from "./after.ts";
import {
  contracts,
  replaySecond,
  type Second,
  secondChoices,
} from "./second.ts";

export const stormMoves = {
  signal: { place: "旧灯塔", label: "请周姐沿灯号接应", fuel: 0 },
  channel: { place: "外侧航道", label: "由丁师傅带跑内线", fuel: 1 },
  lift: { place: "岬角诊所", label: "为许医师派一趟转运船", fuel: 1 },
  oldRoad: { place: "岬角学校", label: "打开旧堤道，把人接进学校", fuel: 0 },
  pilotMeet: { place: "退水码头", label: "找丁师傅补画航线", fuel: 0 },
  triage: { place: "岬角诊所", label: "重新核对床位与名单", fuel: 0 },
  shelterCheck: { place: "岬角学校", label: "请程栖清点接待条件", fuel: 0 },
  crosscheck: { place: "渡运站", label: "收齐两岸的交接记录", fuel: 0 },
  settleOil: { place: "退水码头", label: "归还上次借来的应急油", fuel: 1 },
  radio: { place: "盐埠红门", label: "用铜钥匙开启电台", fuel: 0 },
  trace: { place: "封存货栈", label: "核对乙七的六份船资", fuel: 0 },
  ferry: { place: "盐埠石阶", label: "让小艇折返接六名修网人", fuel: 1 },
  flats: { place: "听潮滩", label: "和沈姨逐户试响，填写潮册", fuel: 0 },
  sound: { place: "北汊", label: "跟丁师傅举旗试航", fuel: 1 },
  shareLog: { place: "退水码头", label: "把潮册送上船，商定回声", fuel: 0 },
  shareFlag: { place: "旧灯塔", label: "把黄旗留在塔上，约定接力", fuel: 0 },
  locker: { place: "岬角学校", label: "用九号牌打开体育室的柜子", fuel: 0 },
  mooring: { place: "外侧航道", label: "沿第二个绳结潜查旧锚", fuel: 1 },
  press: { place: "渡运站", label: "用蓝联拓出被压平的方框", fuel: 0 },
  mattress: { place: "岬角学校", label: "拆开第九张床缝死的床沿", fuel: 0 },
  cleat: { place: "退水码头", label: "撬起九号缆桩的铁盖", fuel: 0 },
  spool: { place: "渡运站", label: "倒转报班机的旧纸卷", fuel: 0 },
  manifest: { place: "渡运站", label: "用三件证物复原换班簿", fuel: 0 },
  standby: { place: "渡运站", label: "继续值守，等下一班雨情", fuel: 0 },
} as const;
export type StormMove = keyof typeof stormMoves;

export const responses = {
  chain: "按约定启用灯号接力",
  route: "按实测航线完成撤离",
  ward: "把有限船位优先留给诊所",
  refuge: "结束出船，按就地安置交班",
} as const;
export type Response = keyof typeof responses;

export const councilMoves = {
  captains: { place: "周姐", label: "请接应船推一名代表" },
  chart: { place: "丁师傅", label: "请船工把实测海图挂到会上" },
  doctor: { place: "许医师", label: "请医师核对转运顺序" },
  openLedger: { place: "渡运站", label: "公开两岸签收记录" },
  caretaker: { place: "程栖", label: "请学校交代实际接待人数" },
  keeper: { place: "修船棚", label: "请阿禾隔帘作证，隐去姓名" },
  clerk: { place: "封存货栈", label: "请收费员交出撤站后的账页" },
  shoreVoice: { place: "沈姨", label: "请沈姨说明岸上预警" },
  boatVoice: { place: "丁师傅", label: "请丁师傅说明海上回声" },
  repay: { place: "借油的船主", label: "补还油款（不占议事轮次）" },
  vote: { place: "议事桌", label: "请代表签署限载和暂停条件" },
  nightShift: { place: "程栖", label: "请程栖交出夜班钥匙" },
  apprentice: { place: "丁师傅", label: "请师徒分别画出下锚点" },
  receipt: { place: "周姐", label: "让周姐当众拆开空船票袋" },
  consent: { place: "旁听席", label: "把十二张署名条交还本人决定" },
  redact: { place: "旁听席", label: "按约剪掉姓名，只留换班时刻" },
  listen: { place: "议事桌", label: "把这轮时间留给旁听席" },
} as const;
export type CouncilMove = keyof typeof councilMoves;

export const accords = {
  mutual: "签下两岸共同值守的接力公约",
  measured: "建立有试航记录的有限复航制度",
  accountable: "公开停航记录，恢复联合复核",
  essential: "保留常备医疗航班和岸上床位",
  beacon: "给盐埠设常驻呼号，守住证人的秘密",
  restitution: "退还违规船资，把盐埠列回班表",
  watch: "把听潮滩预警写进轮值表",
  crossing: "开通北汊领航班",
  duet: "由守塔人和领航员共同发令",
  deferred: "暂缓签章，先保留现有互助安排",
  respite: "为陪护者留一间轮休室",
  tandem: "改由师徒分船复测，双签后移标",
  returnPost: "把空船改成有回执的岛际邮班",
  byName: "把自愿署名的夜班补入正式工册",
  byHour: "封存姓名，按时段设立匿名替班席",
  ...lastWords,
  [seal.id]: seal.label,
  ...winters,
  ...contracts,
  ...handovers,
  ...farewells,
} as const;
export type Accord = keyof typeof accords;
export type RecordId = Plan | Accord;

export const cases = {
  cot: {
    sources: ["essential", "mutual", "deferred"],
    visit: "shelter",
    event: "locker",
    voice: "nightShift",
    ally: "doctor",
    ending: "respite",
    hint: "先查停航记录或给诊所送油，再拟定转运名单。暴雨时去学校。",
  },
  knot: {
    sources: ["measured", "watch", "crossing", "duet"],
    visit: "survey",
    event: "mooring",
    voice: "apprentice",
    ally: "chart",
    ending: "tandem",
    hint: "先登塔或请船工指路，落潮时实测浮标。防汛时留一格油。",
  },
  carbon: {
    sources: ["accountable", "beacon", "restitution"],
    visit: "dispatch",
    event: "press",
    voice: "receipt",
    ally: "openLedger",
    ending: "returnPost",
    hint: "调出停航记录，暴雨时先收齐两岸签收页，再回渡运站。",
  },
} as const satisfies Record<
  Lead,
  {
    sources: Accord[];
    visit: Outing;
    event: StormMove;
    voice: CouncilMove;
    ally: CouncilMove;
    ending: Accord;
    hint: string;
  }
>;

export const connections = {
  stitch: {
    pair: ["cot", "carbon"],
    visit: "shelter",
    event: "mattress",
    hint: "查停航记录或给诊所送油，再和许医师拟转运名单。",
    finding:
      "把换班布条铺在退件拓印上，每道针脚都正对一个指印。第十二道只缝了一半，旁边的小字是「等船」。",
  },
  rivet: {
    pair: ["knot", "cot"],
    visit: "pilot",
    event: "cleat",
    hint: "去码头核对卸货单，请老船工指出旧线。",
    finding:
      "铭牌背面有一道开口的小圆圈。程栖在布条上描过同样的圈，旁边写着九。旧港的缆桩也这样编号。",
  },
  docket: {
    pair: ["carbon", "knot"],
    visit: "audit",
    event: "spool",
    hint: "调停航记录、核对卸货单，再请调度员当面对时。",
    finding:
      "把拓印的折痕抵住铭牌边缘，退件号末尾的缺口刚好补成一个班次。报班机在停航后仍然走了十五分钟。",
  },
} as const satisfies Record<
  Link,
  {
    pair: [Lead, Lead];
    visit: Outing;
    event: StormMove;
    hint: string;
    finding: string;
  }
>;

export function connection(save: Save) {
  const id = save.history[0];
  return isLink(id) ? connections[id] : undefined;
}

export function unlockedLeads(records: RecordId[]) {
  return (Object.keys(cases) as Lead[]).filter((id) =>
    cases[id].sources.some((source) => records.includes(source)),
  );
}

export function investigation(save: Save) {
  const lead = save.history[0];
  return isLead(lead) ? cases[lead] : undefined;
}

export type Save = {
  history: Outing[];
  finale?: Finale;
  weave?: string[];
  year?: After;
  second?: Second;
  third?: Third;
  decade?: Decade;
  plan?: Plan;
  storm?: StormMove[];
  response?: Response;
  council?: CouncilMove[];
};

export type Campaign = { save: Save; firstFuel: number; accord?: Accord };
export function hasProgress(save: Save) {
  return Boolean(
    save.decade ||
    save.third ||
    save.second ||
    save.year ||
    save.weave ||
    save.finale ||
    save.history.length ||
    save.plan,
  );
}
export function startLetter(memory: Memory[]): Campaign {
  return { save: { history: [], finale: { memory, steps: [] } }, firstFuel: 0 };
}
export function startWeave(): Campaign {
  return { save: { history: [], weave: [] }, firstFuel: 0 };
}
export function startYear(legacy: Legacy[]): Campaign {
  return { save: { history: [], year: { legacy, steps: [] } }, firstFuel: 0 };
}
export function startDecade(third: Third, line: Line): Campaign {
  return {
    save: { history: [], decade: { third, line, steps: [] } },
    firstFuel: 0,
  };
}
export function startThird(second: Second, contract: Contract): Campaign {
  return {
    save: { history: [], third: { second, contract, steps: [] } },
    firstFuel: 0,
  };
}
export function startSecond(first: After, winter: Winter): Campaign {
  return {
    save: { history: [], second: { first, winter, steps: [] } },
    firstFuel: 0,
  };
}
type Phase =
  | "decade"
  | "third"
  | "second"
  | "year"
  | "weave"
  | "finale"
  | "outings"
  | "firstPlan"
  | "firstClose"
  | "storm"
  | "response"
  | "secondClose"
  | "council"
  | "accord"
  | "ending";

export const stormTurns = 3;
export const councilTurns = 3;

export function roundsUsed(council: CouncilMove[]) {
  return council.length - Number(council.includes("repay"));
}

export function phase({ save, accord }: Campaign): Phase {
  if (accord) return "ending";
  if (save.decade) return "decade";
  if (save.third) return "third";
  if (save.second) return "second";
  if (save.year) return "year";
  if (save.weave) return "weave";
  if (save.finale) return "finale";
  if (!save.plan)
    return save.history.length < watches.length ? "outings" : "firstPlan";
  if (!save.storm) return "firstClose";
  if (!save.response)
    return save.storm.length < stormTurns ? "storm" : "response";
  if (!save.council) return "secondClose";
  return roundsUsed(save.council) < councilTurns ? "council" : "accord";
}

export function fuel({ save, firstFuel }: Campaign) {
  const departure = save.plan === "passage" || save.plan === "medical";
  const remaining = firstFuel - Number(departure);
  if (!save.storm) return remaining;
  const stock = save.history.length ? remaining + 1 : 2;
  return save.storm.reduce((left, move) => left - stormMoves[move].fuel, stock);
}

function stormLock(run: Campaign, id: StormMove) {
  const { history, plan, storm } = run.save;
  if (storm?.includes(id) && id !== "standby") return "本章已办";
  if (fuel(run) < stormMoves[id].fuel) return "应急油不足";
  switch (id) {
    case "mattress":
    case "cleat":
    case "spool": {
      const path = connection(run.save);
      return path && history.includes(path.visit)
        ? ""
        : (path?.hint ?? "未接手合查");
    }
    case "manifest": {
      const path = connection(run.save);
      return path && storm?.includes(path.event) ? "" : "先拿到换班簿的残页";
    }
    case "locker":
    case "mooring":
    case "press": {
      const file = investigation(run.save);
      if (file?.event !== id) return "缺少调查线索";
      if (!history.includes(file.visit)) return file.hint;
      return id === "press" && !storm?.includes("crosscheck")
        ? "先收齐两岸签收页"
        : "";
    }
    case "signal":
      return plan === "relay" || history.includes("repair")
        ? ""
        : "需要已修通的灯号，或上一章签下的接应";
    case "channel":
      return plan === "passage" ||
        (history.includes("survey") && history.includes("pilot")) ||
        storm?.includes("pilotMeet")
        ? ""
        : "先请丁师傅补画航线，或凭首章实测记录和船工的潮图带航";
    case "lift":
      return plan === "medical" ||
        history.includes("shelter") ||
        storm?.includes("triage")
        ? ""
        : "需要许医师确认的转运名单";
    case "oldRoad":
      return plan === "hold" ||
        plan === "inquiry" ||
        storm?.includes("shelterCheck")
        ? ""
        : "先让程栖确认旧堤道和学校能够接人";
    case "pilotMeet":
      return plan === "passage" ||
        history.some((move) => move === "wharf" || move === "tower") ||
        storm?.includes("oldRoad")
        ? ""
        : "从码头或旧堤找到认识内线的船工";
    case "triage":
      return plan === "medical" ||
        history.some((move) => move === "clinic" || move === "shelter") ||
        storm?.includes("oldRoad")
        ? ""
        : "需要诊所旧联络，或请旧堤上转移的人带路";
    case "crosscheck":
      return plan === "inquiry" ||
        history.includes("audit") ||
        storm?.includes("oldRoad")
        ? ""
        : "需要调查通知，或到学校拿齐两边的签收页";
    case "radio":
      if (!history.includes("promise")) return "需要阿禾交给你的铜钥匙";
      return storm?.includes("oldRoad") ||
        history.includes("repair") ||
        plan === "inquiry" ||
        plan === "hold"
        ? ""
        : "先从旧堤靠近红门，或凭灯塔定位";
    case "trace":
      if (!history.includes("report")) return "需要首章公开的乙七封条";
      return storm?.includes("crosscheck") ? "" : "先收齐两岸签收页";
    case "ferry":
      return storm?.some((move) => move === "radio" || move === "trace")
        ? ""
        : "先从电台或船资记录确认六人的位置";
    case "flats":
      return history.includes("landHorn") ? "" : "沈姨需要铜簧装好岸上雾号";
    case "sound":
      return history.includes("bowHorn") ? "" : "丁师傅需要铜簧装好船头雾号";
    case "shareLog":
      return storm?.includes("flats") ? "" : "先在听潮滩记下实测时刻";
    case "shareFlag":
      return storm?.includes("sound") ? "" : "先在北汊验证旗语";
    case "settleOil":
      return history.includes("reserve") ? "" : "本次没有要归还的旧借油";
    default:
      return "";
  }
}

function responseLock(save: Save, id: Response) {
  switch (id) {
    case "chain":
      return save.storm?.includes("signal") ? "" : "还没确认两岸接应";
    case "route":
      return save.storm?.includes("channel") ? "" : "还没完成带航";
    case "ward":
      return save.storm?.includes("lift") ? "" : "还没完成医疗转运";
    default:
      return "";
  }
}

export function owesOil(save: Save) {
  return (
    save.history.includes("reserve") &&
    !save.storm?.includes("settleOil") &&
    !save.council?.includes("repay")
  );
}

function councilLock(save: Save, id: CouncilMove) {
  const { council, history, plan, response, storm } = save;
  if (council?.includes(id) && id !== "listen") return "本章已办";
  switch (id) {
    case "consent":
    case "redact":
      if (!storm?.includes("manifest")) return "尚未复原换班簿";
      return council?.includes(id === "consent" ? "redact" : "consent")
        ? "署名方式已经决定"
        : "";
    case "nightShift":
      return storm?.includes("locker") ? "" : "先打开九号柜";
    case "apprentice":
      return storm?.includes("mooring") ? "" : "先潜查旧锚";
    case "receipt":
      return storm?.includes("press") ? "" : "先拓出蓝联";
    case "captains":
      return plan === "relay" ||
        response === "chain" ||
        history.includes("shore") ||
        storm?.includes("ferry") ||
        storm?.includes("signal")
        ? ""
        : "需要已经建立联系的接应船";
    case "chart":
      return plan === "passage" ||
        history.includes("survey") ||
        storm?.includes("channel")
        ? ""
        : "需要首章实测记录或防汛时的带航记录";
    case "doctor":
      return plan === "medical" ||
        response === "ward" ||
        history.includes("clinic") ||
        history.includes("shelter") ||
        storm?.includes("lift") ||
        storm?.includes("triage")
        ? ""
        : "先联系诊所、核对名单或完成转运";
    case "openLedger":
      return storm?.includes("manifest") ||
        plan === "inquiry" ||
        history.includes("audit") ||
        storm?.includes("crosscheck")
        ? ""
        : "需要上一章留存的原件或两岸签收记录";
    case "caretaker":
      return storm?.includes("manifest") ||
        plan === "hold" ||
        response === "refuge" ||
        storm?.includes("oldRoad") ||
        storm?.includes("shelterCheck")
        ? ""
        : "需要走过接待点，或者第二章采用就地安置";
    case "keeper":
      return storm?.includes("radio") ? "" : "需保守秘密并接通盐埠电台";
    case "clerk":
      return storm?.includes("trace") ? "" : "需追查乙七的收款记录";
    case "shoreVoice":
      return storm?.includes("flats") || storm?.includes("shareFlag")
        ? ""
        : "需要沈姨亲历滩头试响，或收到船方的黄旗";
    case "boatVoice":
      return storm?.includes("sound") || storm?.includes("shareLog")
        ? ""
        : "需要丁师傅亲自试航，或收到岸上的潮册";
    case "repay":
      return owesOil(save) ? "" : "眼下没有未偿的借油";
    case "vote":
      return council?.some(
        (move) =>
          move === "receipt" ||
          move === "shoreVoice" ||
          move === "boatVoice" ||
          move === "captains" ||
          move === "chart" ||
          move === "doctor" ||
          move === "caretaker",
      )
        ? ""
        : "先让船方、诊所或接待方到席";
    default:
      return "";
  }
}

function accordLock(save: Save, id: Accord) {
  const spoke = (move: CouncilMove) => save.council?.includes(move);
  switch (id) {
    case "byName":
      return spoke("consent") && spoke("openLedger") && spoke("caretaker")
        ? ""
        : "请本人决定署名，公开签收记录并请学校核实";
    case "byHour":
      return spoke("redact") && spoke("caretaker") && spoke("vote")
        ? ""
        : "剪去姓名，请学校核实并签字";
    case "respite":
    case "tandem":
    case "returnPost": {
      const file = investigation(save);
      if (!file || file.ending !== id) return "缺少调查线索";
      if (id === "tandem" && owesOil(save)) return "先还清借油";
      return spoke(file.voice) && spoke(file.ally) && spoke("vote")
        ? ""
        : "需要当事人、佐证和签字";
    }
    case "watch":
      return save.storm?.includes("flats") &&
        spoke("shoreVoice") &&
        spoke("vote")
        ? ""
        : "需要滩头试响、沈姨的证词和执行签字";
    case "crossing":
      if (owesOil(save)) return "先还清借油，船主才肯轮值";
      return save.storm?.includes("sound") &&
        spoke("boatVoice") &&
        spoke("vote")
        ? ""
        : "需要北汊试航、丁师傅的证词和执行签字";
    case "duet":
      if (owesOil(save)) return "先还清借油，船主才肯轮值";
      return spoke("shoreVoice") && spoke("boatVoice") && spoke("vote")
        ? ""
        : "转交潮册或黄旗，请双方到场并签字";
    case "beacon":
      if (!save.storm?.includes("ferry")) return "还缺接回六人的航行记录";
      return spoke("keeper") && spoke("captains") && spoke("vote")
        ? ""
        : "需匿名证词、接应船代表和签字";
    case "restitution":
      if (!save.storm?.includes("ferry")) return "要先接回六位缴费人";
      return spoke("clerk") && spoke("openLedger") && spoke("caretaker")
        ? ""
        : "需收费员账页、签收原件和接待人数";
    case "mutual":
      if (owesOil(save)) return "旧借据还没结清，船主拒绝再担保";
      return spoke("captains") && spoke("caretaker") && spoke("vote")
        ? ""
        : "需要接应船与接待点同时承诺，再签下停航条件";
    case "measured":
      return spoke("chart") && spoke("vote") ? "" : "需要实测海图和限载签字";
    case "accountable":
      return spoke("openLedger") && (spoke("chart") || spoke("caretaker"))
        ? ""
        : "需要公开原件，并由现场当事方交叉核对";
    case "essential":
      return spoke("doctor") && spoke("caretaker") && spoke("vote")
        ? ""
        : "需要医师名单、岸上床位和执行方签字";
    default:
      return "";
  }
}

type Choice = Decision & {
  place: string;
  fuel?: number;
};

export function choices(
  run: Campaign,
  records: RecordId[] = [],
  joint = false,
): Choice[] {
  const path = connection(run.save);
  const file = investigation(run.save);
  const { save } = run;
  switch (phase(run)) {
    case "decade":
      return decadeChoices(save.decade!);
    case "third":
      return thirdChoices(save.third!);
    case "second":
      return secondChoices(save.second!);
    case "year":
      return afterChoices(save.year!);
    case "weave":
      return weaveChoices(save.weave!);
    case "finale":
      return letterChoices(save.finale!);
    case "outings":
      return (Object.keys(outings) as Outing[])
        .filter((id) =>
          isLink(id)
            ? joint && !save.history.length
            : !isLead(id) ||
              (!save.history.length && unlockedLeads(records).includes(id)),
        )
        .map((id) => ({
          id,
          ...outings[id],
          reason: outingLock(
            { history: save.history, fuel: run.firstFuel },
            id,
          ),
        }));
    case "firstPlan":
      return (Object.keys(plans) as Plan[]).map((id) => ({
        id,
        label: plans[id],
        place: "签发安排",
        fuel: id === "medical" || id === "passage" ? 1 : 0,
        reason: planLock({ history: save.history, fuel: run.firstFuel }, id),
      }));
    case "firstClose":
      return [
        {
          id: "startStorm",
          label: "继续第二章 · 灯号之外",
          place: "保留本次交班",
        },
      ];
    case "storm":
      return (Object.keys(stormMoves) as StormMove[])
        .filter((id) =>
          id === "manifest"
            ? !!path
            : !Object.values(connections).some((item) => item.event === id) ||
              path?.event === id,
        )
        .filter(
          (id) =>
            !Object.values(cases).some((item) => item.event === id) ||
            file?.event === id,
        )
        .map((id) => ({
          id,
          ...stormMoves[id],
          reason: stormLock(run, id),
        }));
    case "response":
      return (Object.keys(responses) as Response[]).map((id) => ({
        id,
        label: responses[id],
        place: "暴雨交班",
        reason: responseLock(save, id),
      }));
    case "secondClose":
      return [
        {
          id: "startCouncil",
          label: "继续第三章 · 复航公约",
          place: "带上本次交班记录",
        },
      ];
    case "council":
      return (Object.keys(councilMoves) as CouncilMove[])
        .filter((id) => !!path || (id !== "consent" && id !== "redact"))
        .filter(
          (id) =>
            !Object.values(cases).some((item) => item.voice === id) ||
            file?.voice === id,
        )
        .map((id) => ({
          id,
          ...councilMoves[id],
          reason: councilLock(save, id),
        }));
    case "accord":
      return (Object.keys(accords) as Accord[])
        .filter(
          (id) =>
            !Object.hasOwn(farewells, id) &&
            !Object.hasOwn(handovers, id) &&
            !Object.hasOwn(contracts, id) &&
            !Object.hasOwn(winters, id) &&
            id !== seal.id &&
            !Object.hasOwn(lastWords, id),
        )
        .filter((id) => !!path || (id !== "byName" && id !== "byHour"))
        .filter(
          (id) =>
            !Object.values(cases).some((item) => item.ending === id) ||
            file?.ending === id,
        )
        .map((id) => ({
          id,
          label: accords[id],
          place: "最后表决",
          reason: accordLock(save, id),
        }));
    case "ending":
      return [];
  }
}

function storyRules(
  records: RecordId[] = [],
  joint = false,
): DecisionRules<Campaign, Choice> {
  return {
    choices: (state) => choices(state, records, joint),
    step: (state, id) => resolve(state, id),
    ended: (state) => Boolean(state.accord),
  };
}

function resolve(run: Campaign, id: string): Campaign | null {
  const { save } = run;
  switch (phase(run)) {
    case "decade": {
      if (Object.hasOwn(farewells, id)) return { ...run, accord: id as Accord };
      const decade = save.decade!;
      return {
        ...run,
        save: { ...save, decade: { ...decade, steps: [...decade.steps, id] } },
      };
    }
    case "third": {
      if (Object.hasOwn(handovers, id)) return { ...run, accord: id as Accord };
      const third = save.third!;
      return {
        ...run,
        save: { ...save, third: { ...third, steps: [...third.steps, id] } },
      };
    }
    case "second": {
      if (Object.hasOwn(contracts, id)) return { ...run, accord: id as Accord };
      const second = save.second!;
      return {
        ...run,
        save: { ...save, second: { ...second, steps: [...second.steps, id] } },
      };
    }
    case "year": {
      if (Object.hasOwn(winters, id)) return { ...run, accord: id as Accord };
      const year = save.year!;
      return {
        ...run,
        save: { ...save, year: { ...year, steps: [...year.steps, id] } },
      };
    }
    case "weave": {
      if (id === seal.id) return { ...run, accord: seal.id };
      const steps = save.weave!;
      const release = steps.length % 2 === 1 && steps.at(-1) === id;
      return {
        ...run,
        save: { ...save, weave: release ? steps.slice(0, -1) : [...steps, id] },
      };
    }
    case "finale": {
      const finale = save.finale!;
      if (Object.hasOwn(lastWords, id)) return { ...run, accord: id as Accord };
      return {
        ...run,
        save: {
          ...save,
          finale: {
            ...finale,
            steps: [...finale.steps, id as Finale["steps"][number]],
          },
        },
      };
    }
    case "outings":
      return opening([...save.history, id]);
    case "firstPlan":
      return { ...run, save: { ...save, plan: id as Plan } };
    case "firstClose":
      return { ...run, save: { ...save, storm: [] } };
    case "storm":
      return {
        ...run,
        save: { ...save, storm: [...save.storm!, id as StormMove] },
      };
    case "response":
      return { ...run, save: { ...save, response: id as Response } };
    case "secondClose":
      return { ...run, save: { ...save, council: [] } };
    case "council":
      return {
        ...run,
        save: { ...save, council: [...save.council!, id as CouncilMove] },
      };
    case "accord":
      return { ...run, accord: id as Accord };
    case "ending":
      return null;
  }
}

export function advance(
  run: Campaign,
  id: string,
  records: RecordId[] = [],
  joint = false,
): Campaign | null {
  return advanceDecision(storyRules(records, joint), run, id);
}

export function opening(history: unknown): Campaign | null {
  const first = replay(history);
  return first
    ? { save: { history: first.history }, firstFuel: first.fuel }
    : null;
}

export function fromArchive(plan: Plan): Campaign {
  return { save: { history: [], plan, storm: [] }, firstFuel: 0 };
}

export function replayCampaign(
  value: Record<string, unknown>,
): Campaign | null {
  if (
    value.decade !== undefined ||
    value.third !== undefined ||
    value.second !== undefined ||
    value.year !== undefined ||
    value.finale !== undefined ||
    value.weave !== undefined
  ) {
    if (
      !Array.isArray(value.history) ||
      value.history.length ||
      ["plan", "storm", "response", "council"].some((key) => key in value)
    )
      return null;
    if (value.decade !== undefined) {
      if (
        value.third !== undefined ||
        value.second !== undefined ||
        value.year !== undefined ||
        value.weave !== undefined ||
        value.finale !== undefined
      )
        return null;
      const decade = replayDecade(value.decade);
      return decade ? { save: { history: [], decade }, firstFuel: 0 } : null;
    }
    if (value.third !== undefined) {
      if (
        value.second !== undefined ||
        value.year !== undefined ||
        value.weave !== undefined ||
        value.finale !== undefined
      )
        return null;
      const third = replayThird(value.third);
      return third ? { save: { history: [], third }, firstFuel: 0 } : null;
    }
    if (value.second !== undefined) {
      if (
        value.year !== undefined ||
        value.weave !== undefined ||
        value.finale !== undefined
      )
        return null;
      const second = replaySecond(value.second);
      return second ? { save: { history: [], second }, firstFuel: 0 } : null;
    }
    if (value.year !== undefined) {
      if (value.weave !== undefined || value.finale !== undefined) return null;
      const year = replayYear(value.year);
      return year ? { save: { history: [], year }, firstFuel: 0 } : null;
    }
    if (value.weave !== undefined) {
      if (
        value.finale !== undefined ||
        !Array.isArray(value.weave) ||
        value.weave.length > 9
      )
        return null;
      return replayDecisions(
        {
          choices: (state) => choices(state),
          step: (state, id) => {
            const next = resolve(state, id);
            return next &&
              !next.accord &&
              next.save.weave!.length > state.save.weave!.length
              ? next
              : null;
          },
          ended: (state) => Boolean(state.accord),
        },
        startWeave(),
        value.weave,
      );
    }
    const finale = replayLetter(value.finale);
    return finale ? { save: { history: [], finale }, firstFuel: 0 } : null;
  }
  let run = opening(value.history);
  if (!run) return null;
  const rules = storyRules();
  if (value.plan !== undefined) {
    if (typeof value.plan !== "string" || !Object.hasOwn(plans, value.plan))
      return null;
    run = run.save.history.length
      ? advance(run, value.plan)
      : fromArchive(value.plan as Plan);
    if (!run || (!run.save.history.length && value.storm === undefined))
      return null;
  }
  if (value.storm !== undefined) {
    if (!Array.isArray(value.storm) || value.storm.length > stormTurns)
      return null;
    run = run.save.storm ? run : advance(run, "startStorm");
    if (!run) return null;
    run = replayDecisions(rules, run, value.storm);
    if (!run) return null;
  }
  if (value.response !== undefined) {
    if (
      typeof value.response !== "string" ||
      !Object.hasOwn(responses, value.response)
    )
      return null;
    run = advance(run, value.response);
    if (!run) return null;
  }
  if (value.council !== undefined) {
    if (
      !Array.isArray(value.council) ||
      value.council.length > councilTurns + 1
    )
      return null;
    run = advance(run, "startCouncil");
    if (!run) return null;
    run = replayDecisions(rules, run, value.council);
  }
  return run;
}
