export const watches = [
  "第一日 · 上午",
  "第一日 · 傍晚",
  "第二日 · 上午",
  "第二日 · 傍晚",
  "第三日 · 上午",
  "第三日 · 傍晚",
];

export const investigations = {
  cot: { place: "岬角诊所", label: "程栖 · 借来的第九张床", fuel: 0 },
  knot: { place: "退水码头", label: "丁师傅 · 水下的第二个结", fuel: 0 },
  carbon: { place: "渡运站", label: "周姐 · 没有抬头的蓝联", fuel: 0 },
} as const;
export type Lead = keyof typeof investigations;
export function isLead(id: string): id is Lead {
  return Object.hasOwn(investigations, id);
}

export const links = {
  stitch: { place: "岬角诊所", label: "布条 × 拓印 · 追查十二个指印", fuel: 0 },
  rivet: { place: "退水码头", label: "铭牌 × 布条 · 寻找第九号泊位", fuel: 0 },
  docket: { place: "渡运站", label: "拓印 × 铭牌 · 复原空船班次", fuel: 0 },
} as const;
export type Link = keyof typeof links;
export function isLink(id: string): id is Link {
  return Object.hasOwn(links, id);
}

export const outings = {
  ...links,
  ...investigations,
  dispatch: { place: "渡运站", label: "调出停航记录", fuel: 0 },
  clinic: { place: "岬角诊所", label: "给诊所送油", fuel: 2 },
  wharf: { place: "退水码头", label: "核对昨夜的卸货单", fuel: 0 },
  tower: { place: "旧灯塔", label: "登塔查看信号装置", fuel: 0 },
  pilot: { place: "退水码头", label: "请老船工指出入港旧线", fuel: 0 },
  survey: { place: "外侧航道", label: "趁落潮实测浮标", fuel: 1 },
  repair: { place: "旧灯塔", label: "把备用灯接回旧线路", fuel: 0 },
  shelter: { place: "岬角诊所", label: "和医师拟定转运名单", fuel: 0 },
  audit: { place: "渡运站", label: "请调度员当面对时", fuel: 0 },
  shore: { place: "外岛码头", label: "让外岛的接应船签字", fuel: 1 },
  parcel: { place: "退水码头", label: "拆开港灯下的油布包", fuel: 0 },
  promise: { place: "修船棚", label: "替送货人保密，收下她的钥匙", fuel: 0 },
  report: { place: "渡运站", label: "公开包裹编号，申请查封货栈", fuel: 0 },
  bellhouse: { place: "北岬钟房", label: "查找防潮箱里的铜簧", fuel: 0 },
  landHorn: { place: "旧灯塔", label: "交给沈姨，修复岸上雾号", fuel: 0 },
  bowHorn: { place: "退水码头", label: "交给丁师傅，装上领航船", fuel: 0 },
  reserve: { place: "退水码头", label: "向渔船借一格应急油", fuel: 0 },
  wait: { place: "渡运站", label: "留守，等下一个值班时段", fuel: 0 },
} as const;
export type Outing = keyof typeof outings;

export const plans = {
  relay: "发出接力灯号，先恢复岛间互助",
  passage: "沿实测航线恢复急件渡运",
  inquiry: "封存两份记录，发出联合调查通知",
  medical: "保留停航令，先为诊所开专班",
  hold: "延长停航，把风险和缺口逐项公布",
} as const;
export type Plan = keyof typeof plans;
type Run = { history: Outing[]; fuel: number };

export function outingLock(run: Run, id: Outing): string {
  if ((isLead(id) || isLink(id)) && run.history.length)
    return "只能在第一天上午接手调查";
  const done = (outing: Outing) => run.history.includes(outing);
  if (done(id) && id !== "wait") return "本次停航期间已经办过";
  if (run.fuel < outings[id].fuel) return "余油不足";
  switch (id) {
    case "pilot":
      return done("wharf") ? "" : "先弄清昨夜是哪个班组卸了货";
    case "survey":
      if (run.history.length < 2) return "最快要等第二天上午的低潮";
      return done("pilot") || done("tower") ? "" : "需要一条可核对的参照线";
    case "repair":
      return done("wharf") && done("tower")
        ? ""
        : "要从码头找来备用灯，并查清灯塔的线路";
    case "shelter":
      return done("clinic") || done("dispatch")
        ? ""
        : "先约到医师，或查到她留在站里的求援单";
    case "audit":
      return done("dispatch") && (done("wharf") || done("survey"))
        ? ""
        : "需要停航记录和一份来自现场的凭据";
    case "shore":
      return done("survey") || done("repair")
        ? ""
        : "先确认航道，或让对岸认出我们的灯号";
    case "parcel":
      return done("wharf") ? "" : "先找到卸货单上的灯箱";
    case "promise":
      if (done("report")) return "编号已经公开，送货人已离开";
      return done("parcel") ? "" : "先查明油布包的来历";
    case "report":
      if (done("promise")) return "你已经答应替送货人保密";
      return done("parcel") && done("dispatch")
        ? ""
        : "要有包裹编号和停航原始联";
    case "bellhouse":
      return done("tower") || done("pilot")
        ? ""
        : "找守塔人或老船工问钟房的小路";
    case "landHorn":
    case "bowHorn":
      if (!done("bellhouse")) return "先去北岬钟房取铜簧";
      if (done("landHorn") || done("bowHorn"))
        return "唯一的铜簧已经装好，无法再拆";
      if (id === "landHorn" && !done("tower")) return "先登塔认识沈姨";
      if (id === "bowHorn" && !done("pilot")) return "先带卸货单请丁师傅指路";
      return "";
    case "reserve":
      return done("clinic") || done("pilot") ? "" : "得先有人肯为渡运站作保";
    default:
      return "";
  }
}

export function replay(history: unknown): Run | null {
  if (!Array.isArray(history) || history.length > watches.length) return null;
  const run: Run = { history: [], fuel: 3 };
  for (const id of history) {
    if (typeof id !== "string" || !Object.hasOwn(outings, id)) return null;
    const outing = id as Outing;
    if (outingLock(run, outing)) return null;
    run.history.push(outing);
    run.fuel += (outing === "reserve" ? 1 : 0) - outings[outing].fuel;
  }
  return run;
}

export function planLock(run: Run, id: Plan): string {
  const done = (outing: Outing) => run.history.includes(outing);
  switch (id) {
    case "relay":
      return done("repair") && done("shore")
        ? ""
        : "灯塔要能传信，对岸也要有船接应";
    case "passage":
      return done("survey") && run.fuel > 0
        ? ""
        : "需要实测航道与至少 1 格余油";
    case "inquiry":
      return done("audit") ? "" : "需要把原始记录和现场证据当面对上";
    case "medical":
      return done("shelter") && run.fuel > 0
        ? ""
        : "需要转运名单与至少 1 格余油";
    default:
      return "";
  }
}
