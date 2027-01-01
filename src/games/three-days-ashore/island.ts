import {
  type Campaign,
  choices,
  connection,
  councilTurns,
  fuel,
  investigation,
  owesOil,
  phase,
  roundsUsed,
  stormMoves,
  stormTurns,
} from "./campaign.ts";
import { outings } from "./rules.ts";

type Entry = [title: string, detail: string, ...actions: string[]];

export function possessions({
  history,
  storm = [],
  council = [],
}: Campaign["save"]) {
  const items: Entry[] = [];
  const path = connection({ history });
  if (path)
    items.push([
      "换班布条 · 旧锚铭牌 · 退件拓印",
      storm.includes("manifest")
        ? "换班簿已复原，议事时决定姓名的去留。"
        : storm.includes(path.event)
          ? "残页已找到，去渡运站复原换班簿。"
          : path.hint,
      path.visit,
      path.event,
      "manifest",
      "consent",
      "redact",
    ]);
  const file = investigation({ history });
  if (file) {
    const found = storm.includes(file.event);
    const proof = {
      locker: ["九号木牌", "换班布条"],
      mooring: ["双结缆绳", "旧锚铭牌"],
      press: ["无名蓝联", "退件拓印"],
    }[file.event];
    items.push([
      proof[Number(found)],
      found
        ? council.includes(file.voice)
          ? "证物已经交到议事桌。"
          : "带到议事桌，请当事人说明。"
        : file.hint,
      file.visit,
      file.event,
      file.voice,
    ]);
  }
  if (history.includes("wharf"))
    items.push([
      "备用港灯",
      history.includes("repair") ? "已装回灯塔" : "可装回旧灯塔",
      "repair",
    ]);
  if (history.includes("pilot"))
    items.push(["纸潮图", "丁师傅画出了旧参照线。", "survey", "channel"]);
  if (history.includes("bellhouse")) {
    if (history.includes("landHorn")) {
      items.push(["铜簧", "已铆在旧灯塔，不能取回。"]);
      items.push([
        "潮册",
        storm.includes("shareLog")
          ? "已交给丁师傅。"
          : storm.includes("flats")
            ? "已记下十二分钟的误差，能交给丁师傅。"
            : "还差听潮滩的实测时间。",
        "flats",
        "shareLog",
      ]);
    } else if (history.includes("bowHorn")) {
      items.push(["铜簧", "已铆在领航船，不能取回。"]);
      items.push([
        "黄旗",
        storm.includes("shareFlag")
          ? "已留在沈姨的塔窗。"
          : storm.includes("sound")
            ? "旗语已验证，可以送上塔。"
            : "去北汊试航时举旗。",
        "sound",
        "shareFlag",
      ]);
    } else
      items.push([
        "铜簧",
        "只有一枚。沈姨要修岸上雾号，丁师傅想装在船头。铆好后就无法拆下。",
        "landHorn",
        "bowHorn",
      ]);
  }
  if (history.includes("parcel"))
    items.push([
      "盐埠旧票",
      history.includes("report")
        ? "乙七已公开，货栈已封存。"
        : history.includes("promise")
          ? "已折起蓝章，为阿禾保密。"
          : "票根盖着乙七蓝章。",
      "promise",
      "report",
      "trace",
    ]);
  if (history.includes("promise"))
    items.push([
      "铜钥匙",
      storm.includes("radio")
        ? "已打开红门，确认石阶位置。"
        : "打开盐埠红门内的电台。",
      "radio",
    ]);
  if (history.includes("reserve"))
    items.push([
      "借油白绳",
      storm.includes("settleOil") || council.includes("repay")
        ? "借据已结清。"
        : "欠一格油。可在防汛时归还，或在议事时补款。",
      "settleOil",
      "repay",
    ]);
  if (history.includes("audit") || storm.includes("crosscheck"))
    items.push(["签收原件", "议事时可让各岛核对。", "openLedger"]);
  return items;
}

export function contacts(save: Campaign["save"]) {
  const { history, storm = [], council = [], plan } = save;
  const people: Entry[] = [];
  const file = investigation(save);
  if (file) {
    const names = {
      locker: "程栖的夜班",
      mooring: "丁师傅的徒弟",
      press: "周姐的邮袋",
    };
    people.push([
      names[file.event],
      council.includes(file.voice)
        ? "已出席说明。"
        : storm.includes(file.event)
          ? "证物在手，你可以请当事人出面，也可以替对方保密。"
          : file.hint,
      file.voice,
    ]);
  }
  if (
    history.includes("tower") ||
    history.includes("bowHorn") ||
    storm.includes("signal") ||
    plan === "relay"
  )
    people.push([
      "沈姨",
      council.includes("shoreVoice")
        ? "已为滩头居民作证。"
        : storm.includes("shareFlag")
          ? "收下黄旗，愿替进港船报信。"
          : history.includes("bowHorn")
            ? "铜簧给了船方，她只肯自己去报汛。试航后再带黄旗来。"
            : storm.includes("flats")
              ? "愿带着蛎棚的实测时间到会。"
              : history.includes("landHorn")
                ? "把潮册托给了你，约你去听潮滩。"
                : "愿带你沿山径去北岬。",
      "bellhouse",
      "landHorn",
      "flats",
      "shareFlag",
      "shoreVoice",
    ]);
  if (
    history.includes("pilot") ||
    history.includes("landHorn") ||
    storm.includes("shareLog") ||
    storm.includes("pilotMeet") ||
    plan === "passage"
  )
    people.push([
      "丁师傅",
      council.includes("boatVoice")
        ? "已答应带头轮值。"
        : storm.includes("shareLog")
          ? "看过潮册，愿意和沈姨同班。"
          : history.includes("landHorn")
            ? "没领到铜簧，对联防有顾虑。把实测潮册带给他。"
            : storm.includes("sound")
              ? "愿意在会上担保北汊航线。"
              : history.includes("bowHorn")
                ? "把黄旗交给了你，等你一起试航。"
                : "肯为借油作保，也知道钟房的小路。",
      "bellhouse",
      "bowHorn",
      "sound",
      "shareLog",
      "boatVoice",
    ]);
  if (history.includes("parcel"))
    people.push([
      "阿禾",
      history.includes("report")
        ? "票号公开后，她离开了修船棚。"
        : council.includes("keeper")
          ? "已隔帘作证。"
          : history.includes("promise")
            ? "托你保密，愿意用电台联络。"
            : "等你决定是否保密。",
      "promise",
      "radio",
      "keeper",
    ]);
  if (
    history.includes("clinic") ||
    history.includes("shelter") ||
    storm.includes("triage") ||
    storm.includes("lift") ||
    plan === "medical"
  )
    people.push([
      "许医师",
      council.includes("doctor")
        ? "已提交转运顺序。"
        : storm.includes("lift")
          ? "已接到患者，愿意核对转运名单。"
          : history.includes("clinic")
            ? "记得你送的油，愿替你作保。"
            : "愿意核对转运名单。",
      "reserve",
      "shelter",
      "lift",
      "doctor",
    ]);
  if (
    history.includes("shore") ||
    storm.includes("signal") ||
    storm.includes("ferry") ||
    plan === "relay"
  )
    people.push([
      "周姐",
      council.includes("captains") ? "已代表船方出席。" : "愿意协调接应船。",
      "signal",
      "captains",
    ]);
  if (
    storm.includes("manifest") ||
    storm.includes("shelterCheck") ||
    storm.includes("oldRoad") ||
    save.response === "refuge" ||
    plan === "hold"
  )
    people.push([
      "程栖",
      council.includes("caretaker")
        ? "已确认学校的接待人数。"
        : "愿意开放学校，接待滞留的岛民。",
      "oldRoad",
      "caretaker",
    ]);
  return people;
}

export function hornNote(run: Campaign) {
  const { save, accord } = run;
  const { history, storm = [], council = [] } = save;
  if (!history.includes("bellhouse")) return "";
  const land = history.includes("landHorn"),
    bow = history.includes("bowHorn");
  const joined = storm.includes("shareFlag") || storm.includes("shareLog");
  if (accord) {
    if (accord === "duet") return "";
    if (joined)
      return "两张领条仍钉在一起。虽然联防没有写进公约，沈姨和丁师傅还是约好了下一次试班。";
    if (land) return "丁师傅把落空的领条收回船舱。沈姨的雾号只管得了岸上。";
    if (bow) return "塔窗没有挂上黄旗，沈姨仍要自己去通知堤后的人。";
    return "交班时，铜簧还在行囊里，两张领条都没有签收。";
  }
  if (!land && !bow)
    return save.plan
      ? "交班时没有分配铜簧，雾号仍未装好。"
      : "从行囊交出铜簧，一旦装好就无法改选。";
  if (!save.plan)
    return land
      ? "带潮册去听潮滩，防汛时再回访丁师傅。"
      : "防汛时带黄旗去北汊，试航需要一格油。";
  if (!save.response && (!storm.length || phase(run) === "storm")) {
    if (joined) return "双方愿意出席。议事时请两人作证并签字。";
    if (bow && !storm.includes("sound") && save.storm && !fuel(run))
      return "试航还缺一格油。回溯到防汛用油前，先去北汊。";
    if (
      storm.length === stormTurns - 1 &&
      !storm.includes("flats") &&
      !storm.includes("sound")
    )
      return "只剩一次试响机会。若想两岸联防，回溯后给试响和回访各留一轮。";
    if (land)
      return storm.includes("flats")
        ? "回退水码头交出潮册，争取丁师傅的支持。"
        : "听潮滩等你和沈姨去试响。";
    return storm.includes("sound")
      ? "把黄旗送回旧灯塔，争取沈姨的支持。"
      : "带黄旗去北汊验证船头雾号。";
  }
  if (phase(run) === "accord") return "表决材料已封存，能签的公约列在下方。";
  if (joined) {
    const needs = [
      !council.includes("shoreVoice") && "沈姨作证",
      !council.includes("boatVoice") && "丁师傅作证",
      !council.includes("vote") && "执行方签字",
    ].filter(Boolean);
    if (needs.length > councilTurns - roundsUsed(council))
      return "联防需要三轮议事。回溯到第一次发言前，请双方作证并签字。";
    if (owesOil(save)) return "联防还需结清借油，请在议事结束前补款。";
    return needs.length
      ? "联防还缺" + needs.join("、") + "。"
      : "两人已同意共同发令。";
  }
  if (storm.includes("flats"))
    return "可以请沈姨作证，再请执行方签字，争取滩头预警。";
  if (storm.includes("sound"))
    return owesOil(save)
      ? "北汊领航需要先结清借油，再请丁师傅作证并签字。"
      : "可以请丁师傅作证，再请执行方签字，争取北汊领航。";
  return "雾号没能赶在暴雨前试用，议事时缺少实测凭据。";
}

const positions: Record<string, string> = {
  听潮滩: "1/1",
  北岬钟房: "1/2",
  北汊: "1/3",
  旧灯塔: "2/1",
  渡运站: "2/2",
  外侧航道: "2/3",
  岬角诊所: "3/1",
  退水码头: "3/2",
  外岛码头: "3/3",
  岬角学校: "4/1",
  修船棚: "4/2",
  封存货栈: "4/3",
  盐埠红门: "5/1",
  盐埠石阶: "5/2",
};

export function atlas(run: Campaign) {
  const { history, storm = [], plan } = run.save;
  const visited = new Set<string>([
    ...history.map((id) => outings[id].place),
    ...storm.map((id) => stormMoves[id].place),
  ]);
  const sites: [string, string][] = [
    ["渡运站", "交班簿和两岸签收页都在这里。"],
    ["退水码头", "卸货单能找到丁师傅，也能追查港灯下的包裹。"],
    ["旧灯塔", "沈姨看守内线信号，也认得北岬的山路。"],
    ["岬角诊所", "许医师在等补给和接驳消息。"],
  ];
  if (history.includes("wharf"))
    sites.push(["修船棚", "从码头沿船排走到尽头。"]);
  if (history.includes("tower") || history.includes("pilot"))
    sites.push(["北岬钟房", "从塔后山径或船工小道上山。"]);
  if (history.includes("landHorn"))
    sites.push(["听潮滩", "沈姨的雾号能传到哪一排蛎棚？"]);
  if (history.includes("bowHorn"))
    sites.push(["北汊", "狭窄的石湾只容一艘船转弯。"]);
  if (plan) sites.push(["岬角学校", "旧堤是暴雨时的岸上通道。"]);
  if (history.includes("promise"))
    sites.push(["盐埠红门", "旧堤下的电台藏在门后。"]);
  if (history.includes("report"))
    sites.push(["封存货栈", "要进门查乙七，先带齐签收页。"]);
  if (storm.includes("radio") || storm.includes("trace"))
    sites.push(["盐埠石阶", "六名修网人最后传来消息的地方。"]);
  if (history.includes("pilot") || history.includes("tower") || plan)
    sites.push(["外侧航道", "按石桩和潮位校对浮标。"]);
  if (
    history.includes("survey") ||
    history.includes("repair") ||
    plan === "relay"
  )
    sites.push(["外岛码头", "周姐保管着接应时刻表。"]);
  const actions = choices(run);
  return sites.map(([place, detail]) => ({
    place,
    detail,
    position: positions[place],
    visited: visited.has(place),
    actions: actions.filter(
      (choice) =>
        choice.place === place &&
        !visitedAction(choice.id) &&
        (!choice.reason ||
          ![
            "promise",
            "report",
            "shareLog",
            "shareFlag",
            "landHorn",
            "bowHorn",
            "trace",
            "radio",
            "ferry",
          ].includes(choice.id)),
    ),
  }));
  function visitedAction(id: string) {
    return (
      id !== "wait" &&
      id !== "standby" &&
      [...history, ...storm].some((step) => step === id)
    );
  }
}
