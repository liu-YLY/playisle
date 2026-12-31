import {
  type Outing,
  outingLock,
  outings,
  type Plan,
  planLock,
  plans,
  replay,
  watches,
} from "./rules.ts";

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
  repay: { place: "借油的船主", label: "补还油款（不占议事轮次）" },
  vote: { place: "议事桌", label: "请代表签署限载和暂停条件" },
  listen: { place: "议事桌", label: "把这轮时间留给旁听席" },
} as const;
export type CouncilMove = keyof typeof councilMoves;

export const accords = {
  mutual: "签下两岸共同值守的接力公约",
  measured: "建立有试航记录的有限复航制度",
  accountable: "公开停航记录，恢复联合复核",
  essential: "保留常备医疗航班和岸上床位",
  deferred: "暂缓签章，先保留现有互助安排",
} as const;
export type Accord = keyof typeof accords;
export type RecordId = Plan | Accord;

export type Save = {
  history: Outing[];
  plan?: Plan;
  storm?: StormMove[];
  response?: Response;
  council?: CouncilMove[];
};

export type Campaign = { save: Save; firstFuel: number; accord?: Accord };
type Phase =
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

function owesOil(save: Save) {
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
    case "captains":
      return plan === "relay" ||
        response === "chain" ||
        history.includes("shore") ||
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
      return plan === "inquiry" ||
        history.includes("audit") ||
        storm?.includes("crosscheck")
        ? ""
        : "需要上一章留存的原件或两岸签收记录";
    case "caretaker":
      return plan === "hold" ||
        response === "refuge" ||
        storm?.includes("oldRoad") ||
        storm?.includes("shelterCheck")
        ? ""
        : "需要走过接待点，或者第二章采用就地安置";
    case "repay":
      return owesOil(save) ? "" : "眼下没有未偿的借油";
    case "vote":
      return council?.some(
        (move) =>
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

type Choice = {
  id: string;
  label: string;
  place: string;
  fuel?: number;
  reason?: string;
};

export function choices(run: Campaign): Choice[] {
  const { save } = run;
  switch (phase(run)) {
    case "outings":
      return (Object.keys(outings) as Outing[]).map((id) => ({
        id,
        ...outings[id],
        reason: outingLock({ history: save.history, fuel: run.firstFuel }, id),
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
      return (Object.keys(stormMoves) as StormMove[]).map((id) => ({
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
      return (Object.keys(councilMoves) as CouncilMove[]).map((id) => ({
        id,
        ...councilMoves[id],
        reason: councilLock(save, id),
      }));
    case "accord":
      return (Object.keys(accords) as Accord[]).map((id) => ({
        id,
        label: accords[id],
        place: "最后表决",
        reason: accordLock(save, id),
      }));
    case "ending":
      return [];
  }
}

export function advance(run: Campaign, id: string): Campaign | null {
  const option = choices(run).find((choice) => choice.id === id);
  if (!option || option.reason) return null;
  const { save } = run;
  switch (phase(run)) {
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
  let run = opening(value.history);
  if (!run) return null;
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
    for (const id of value.storm) {
      if (!run || typeof id !== "string" || !Object.hasOwn(stormMoves, id))
        return null;
      run = advance(run, id);
    }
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
    for (const id of value.council) {
      if (!run || typeof id !== "string" || !Object.hasOwn(councilMoves, id))
        return null;
      run = advance(run, id);
    }
  }
  return run;
}
