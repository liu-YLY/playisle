import type { Bond, StoryScene } from "../../shared/story/reader.ts";
import {
  ending,
  type LostChoiceId,
  type LostEnding,
  type LostState,
} from "./rules.ts";

export const endingOrder: LostEnding[] = [
  "returned",
  "ticketClaim",
  "driverWitness",
  "leftOnBus",
];

export const endingInfo: Record<
  LostEnding,
  { title: string; text: string; hint: string }
> = {
  returned: {
    title: "失物簿上的第一行",
    text: "你把提包原样送到值班室。值班员打开登记簿，在「末班车」一栏写下时间、包的颜色和你的名字。\n\n没有票根，也没有司机的签名，失主的线索只到这里。但包里那把伞和半盒药，明早就会有人来找。\n\n失物簿上，这是今晚的第一行。",
    hint: "不查票也不问司机，直接把失物送去值班室。",
  },
  ticketClaim: {
    title: "半张剪口票",
    text: "提包和那张剪过口的车票一起摆在值班室的桌上。值班员对照了票号，发现它属于上周末班的一位乘客，失主曾打电话来问过。\n\n「你查得对，这包就是他的。」值班员把票根压在登记簿里。司机始终没有出现，但票上的日期已经替你说完了经过。",
    hint: "先核对车票，再把失物送去值班室。",
  },
  driverWitness: {
    title: "值班簿上的签名",
    text: "你把司机写的值班簿递进窗口。值班员盯着工号看了半天，终于点头：「他肯签字，这包就错不了。」\n\n签名落在失物簿上，比你的名字更靠前。包里的东西一件没少，末班车也还没有回库。",
    hint: "先请司机作证，再把失物送去值班室。",
  },
  leftOnBus: {
    title: "空着的值班室窗口",
    text: "你先问了司机，又回头核对那张车票。等你抬起头，值班室的窗口已经熄了灯。\n\n末班车按点回库，提包还放在长椅上。第二天清晨，保洁员把它交到了失物房——登记簿上只写着「末班车遗留」，没有人知道包里是谁的东西。",
    hint: "两次行动都用来追问，没有在熄灯前把失物送到值班室。",
  },
};

export const endingGroups: { name: string; ids: LostEnding[] }[] = [
  { name: "交还失物", ids: ["returned", "ticketClaim", "driverWitness"] },
  { name: "错过末班", ids: ["leftOnBus"] },
];

export const stepNotes: Record<LostChoiceId, { title: string; text: string }> =
  {
    checkTicket: {
      title: "查票 · 核对票面日期和剪口",
      text: "票号属于上周末班的一位乘客，司机因此不再担保。",
    },
    askDriver: {
      title: "问司机 · 请司机为失物作证",
      text: "司机在值班簿上写下工号，愿意说明提包被落在车上的经过。",
    },
    returnLost: {
      title: "送还失物 · 交到终点站值班室",
      text: "提包在熄灯前有了去处，值班员把它记进失物簿。",
    },
  };

export function scene(state: LostState): StoryScene {
  const result = ending(state);
  if (result) {
    const info = endingInfo[result];
    return {
      current: "末班车 · 结局",
      title: info.title,
      text: info.text,
      note: "这一局已记入结局图鉴。重走可以回到第一次选择之前。",
    };
  }
  if (state.steps.at(-1) === "checkTicket")
    return {
      current: "末班车 · 查票",
      title: "票口剪了一个缺口",
      text: "你举起票根，对着候车室的灯看。剪口很新，日期却是上周的末班车。\n\n司机看见你手里的票，脸色沉了下来：「查票是值班员的事。」他把烟按灭，转身锁上驾驶室的门。无论失物最后交到哪里，他都不肯再为你作证。\n\n现在只剩一个选择：把提包送去值班室。",
      note: "这张票已经用过了，司机也把担保收了回去。",
    };
  if (state.steps.at(-1) === "askDriver")
    return {
      current: "末班车 · 询问司机",
      title: "司机愿意作证",
      text: "司机把烟掐了，从驾驶座下面摸出一本卷边的值班簿。「提包我记得。到终点只剩它一个，失主应该在码头下了车。」\n\n他在簿子上写下自己的工号，愿意替你把经过说清楚。值班室还亮着灯，只是末班车的回库时间就快到了。\n\n接下来，你可以把包交到值班室，也可以再核对那张车票。",
      note: "司机已在值班簿上写下工号。",
    };
  return {
    current: "末班车 · 候车室",
    title: "末班车的失物",
    text: "23:40，终点站的候车室只剩一盏灯。最后一班车刚熄火，司机靠在车门边抽烟，长椅上放着一只没人认领的棕色提包。\n\n值班员说，失物必须在天亮前登记。包侧的口袋里露出一张剪过口的车票，日期和末班车对不上。你可以核对票面，也可以先问问司机，或者趁值班室还开着，直接把包送过去。\n\n两次行动之内，提包得有一个去处。",
    note: "每一次选择都会推进一页。走完后可在结局图鉴里查看其他路线。",
  };
}

export function bonds(state: LostState): Bond[] {
  return [
    {
      from: "你",
      via: state.driverVouched
        ? "已作证"
        : !state.driverTrusted
          ? "已失信"
          : "待询问",
      to: "司机",
      detail: state.driverVouched
        ? "司机在值班簿上写下工号，愿意替失主说明经过。"
        : !state.driverTrusted
          ? "你查了票，司机拒绝再为失物担保。"
          : "司机靠在车门边，还没有开口。",
    },
    {
      from: "你",
      via: state.returned ? "已送还" : "待送还",
      to: "提包",
      detail: state.returned
        ? "提包已经交到终点站值班室。"
        : "棕色提包还放在候车室的长椅上。",
    },
    {
      from: "车票",
      via: state.ticketUsed ? "已核对" : "未核对",
      to: "失主",
      detail: state.ticketUsed
        ? "票号对上了上周末班的一位乘客。"
        : "票面日期和剪口也许能指向失主。",
    },
  ];
}
