import { type Decision, replayDecisions } from "../../shared/story/decision.ts";
import type { Lead } from "./rules.ts";

export const witnesses = ["nightShift", "apprentice", "receipt"] as const;
export type Witness = (typeof witnesses)[number];
export type Memory = Lead | Witness | "beacon" | "restitution";

const visits = {
  kitchen: {
    place: "家里",
    label: "试穿门后的旧拖鞋",
    title: "三十七码半",
    text: "鞋底的三十七被墨水改成了三十八。你把手探进去，左脚尖塞着半寸旧报纸。母亲嫌鞋大，怎么还会问程栖穿几码？",
  },
  landing: {
    place: "九号趸船",
    label: "沿跳板再走一遍",
    title: "一个人的脚程",
    text: "从船头走到病房只要七分钟。你在中间停了一分钟，再按原路走回来，正好十五分钟。那晚有人揽下了一来一回。",
  },
  drawer: {
    place: "渡运站",
    label: "拉开退信抽屉",
    title: "一封退了两遍的信",
    text: "两枚退件戳挤在信角，日期隔了整整一年。收件人那一栏只写着「九号床，夜班」。你从来没听母亲叫过谁的全名。",
  },
  shoes: {
    place: "岬角学校",
    label: "拿换班布条问程栖鞋码",
    title: "鞋尖朝里",
    text: "程栖隔着门比了比布条。「三十八。床底下的鞋每天都有人穿，别凭一双鞋认人。」她把针线盒收回柜里。",
  },
  knots: {
    place: "退水码头",
    label: "请丁师傅比对双结和铭牌",
    title: "两种打结的手势",
    text: "丁师傅把线穿进铭牌的小孔，摇摇头。「船上打结要能解开。这个死结是怕人把纸条抽走。」他没说当年是谁递给他那截线。",
  },
  stamps: {
    place: "渡运站",
    label: "请周姐翻看退件拓印",
    title: "指印外的白边",
    text: "周姐只让你隔着玻璃看。第十二个指印旁有一小块留白，宽度刚好够贴一条布。「退件号可以给你，信里写的事我替她守着。」",
  },
} as const;
const methods = {
  retrace: {
    place: "旧病房",
    label: "穿上旧鞋，把退信送回九号床",
    title: "收信人比你矮一头",
    text: "你穿着那双塞了报纸的鞋，把退信压在九号床头。扶手下面有一道道铅笔印，最高的一道旁边画着两个歪扭的结。你想起来了。工整的字是母亲写的，可每年把信塞进抽屉、盼有人来认领的人是你。",
  },
  privateTalk: {
    place: "灶间",
    label: "合上簿子，只问母亲",
    title: "面汤快凉了",
    text: "「我去接班那天，发烧的是你。」母亲从锅里捞起一碗面。「有人替我送你上岸。我欠她那十五分钟，一直没轮到我还。」",
  },
  callSign: {
    place: "盐埠电台",
    label: "借阿禾的呼号私下回拨",
    title: "第七声之后",
    text: "阿禾还记得你替她藏住姓名的那天。她切断公放，听筒里传来程栖的声音。「是我抱你下的船。那天她把鞋让给我，自己赤着脚跑回去替了我的班。」",
  },
  auditSlip: {
    place: "联查窗口",
    label: "沿退回的船资核对票根",
    title: "第十二号没有欠款",
    text: "你办过盐埠退费，收费员认得你，肯取出夹在账本里的旧底单。末行是「急送幼童，免票」。旁边盖着作废章。那晚在名册上消失的，是陪你过海的人那一班工。",
  },
  joinHands: {
    place: "九号病房",
    label: "请三人坐在同一张床边",
    title: "第十二个手印",
    text: "程栖把鞋摆好，丁师傅解开线，周姐把留白对准针脚。三张残页合成一张代班单。母亲按过手印，却把名字留给送你上岸的程栖。程栖也没签。她怕岛上再有人为了领工钱，把抱孩子的名字写成擅离职守。",
  },
} as const;
export const lastWords = {
  homecoming: "陪母亲把这顿面吃完",
  keepsake: "把鞋和录音亲手送还程栖",
  correction: "申请更正被划掉的那一班",
  relayBook: "请两位当事人各自写下那十五分钟",
  forwarding: "把退信寄给今天的自己",
} as const;
export type LastWord = keyof typeof lastWords;
export const epilogues = {
  forwarding: {
    title: "终于投递的第十三封信",
    text: "你把家里的地址写在新信封上。三天以后，邮递员送来你小时候写下的第一个问题：那晚背我回家的人，后来到家了吗？母亲找来一支铅笔，在两只歪歪的结旁各画了一扇亮灯的窗。",
  },
  homecoming: {
    title: "门口多了一双鞋",
    text: "你没有替母亲寄出回信。第二天，门后挂了一只布袋，里面装着三十七码半和三十八码的两双鞋。以后有人临时来替班，不用再往鞋尖塞报纸。",
  },
  keepsake: {
    title: "只给两个人听的第七声",
    text: "你把录音机放在程栖的饭桌上。母亲在里面问鞋码，程栖笑得说不成话。你等她点头才按下抹音键。后来盐埠每天七点的试呼后，总有两个人约好去哪家吃饭。",
  },
  correction: {
    title: "补发单上的十五分钟",
    text: "你交回票根，留下姓名栏让当事人自己填。公示窗第一次承认，抱孩子离船也算当班。补发的钱不多。丁师傅把那张更正单钉在跳板旁，钉得比班表还低，好让孩子也看得到。",
  },
  relayBook: {
    title: "两行字，一双脚印",
    text: "母亲写「守床十五分钟」，程栖写「抱你过海十五分钟」。你把她们的两张纸并排缝进新簿，留下可拆的活结。搬开床，地板上还有一双小小的泥脚印。原来你早就会走了。她们还是轮换着抱了你一路。",
  },
} satisfies Record<LastWord, { title: string; text: string }>;

const steps = { ...visits, ...methods };
type Step = keyof typeof steps;
export type Finale = { memory: Memory[]; steps: Step[] };
const accounts = {
  shoes: {
    tie: "nightShift",
    title: "针线盒里的半张鞋样",
    text: "程栖记得你请她交出夜班钥匙时，给她留了回家的时间。她取出鞋样。「三十八是我的。你母亲穿三十七码半。那晚我抱着个孩子，没手提鞋，她替我换的。」",
  },
  knots: {
    tie: "apprentice",
    title: "那两个结是我教的",
    text: "你曾让师徒各自画图。丁师傅这回也叫来徒弟，让他亲手拆开第二个结。线芯里卷着一张担架票，背面写着「小孩醒了，抱过去」。落款是九号床。",
  },
  stamps: {
    tie: "receipt",
    title: "第十二封信的背面",
    text: "周姐认出当年请她拆票袋的人。这回她把拓印翻了过来。留白里藏着一张描红纸，歪歪扭扭写着你的乳名。「你妈写的回信，每年都寄给当晚那个替班人。」",
  },
} as const;
export function letterEntry(id: Step, memory: Memory[]) {
  if (id === "shoes" || id === "knots" || id === "stamps") {
    const account = accounts[id];
    if (memory.includes(account.tie)) return account;
  }
  return steps[id];
}
export function memoryNotes({ memory }: Finale) {
  const has = (id: Memory) => memory.includes(id);
  return [
    ["程栖", "cot", "nightShift", "换班布条", "交出夜班钥匙", "shoes"],
    ["丁师傅", "knot", "apprentice", "旧锚铭牌", "师徒分开画图", "knots"],
    ["周姐", "carbon", "receipt", "退件拓印", "当众拆过票袋", "stamps"],
  ].map(([name, proof, tie, item, event, action]) => ({
    name,
    item,
    action,
    detail: !has(proof as Memory)
      ? "缺少" + item
      : has(tie as Memory)
        ? item + " · " + event + "，愿意深谈"
        : item + " · 还未请本人作证",
  }));
}

export function letterScene({ memory, steps: trail }: Finale) {
  const last = trail.at(-1);
  const entry = last
    ? letterEntry(last, memory)
    : {
        title: "母亲问起那双拖鞋",
        text: "信封里那截线掉进了掌心。离末班船开还有三个钟头，每走访一处就用掉一小时。母亲在灶间等你，汤锅下面还压着两只空碗。",
      };
  return {
    current:
      trail.length < 3
        ? "隐藏终章 · 走访 " + (trail.length + 1) + " / 3"
        : trail.length === 3
          ? "隐藏终章 · 核实"
          : "隐藏终章 · 回信",
    title: entry.title,
    text: entry.text,
    note:
      trail.length === 3
        ? "选择一种核实方式。未能办到的安排里可以查到缺少的条件。"
        : "",
  };
}
export function letterChoices({ memory, steps: trail }: Finale) {
  const has = (id: Memory) => memory.includes(id);
  const visited = (id: Step) => trail.includes(id);
  if (trail.length < 3) {
    const required = { shoes: "cot", knots: "knot", stamps: "carbon" } as const;
    return (Object.keys(visits) as (keyof typeof visits)[])
      .filter((id) => !visited(id))
      .map((id) => ({
        id,
        ...visits[id],
        reason:
          id in required && !has(required[id as keyof typeof required])
            ? "旧档缺少这件证物，重新取证后再开启终章"
            : "",
      }));
  }
  if (trail.length === 3) {
    const locks = {
      retrace:
        visited("kitchen") && visited("landing") && visited("drawer")
          ? ""
          : "先试穿拖鞋、走完跳板、找出退信",
      privateTalk: "",
      callSign:
        has("beacon") && visited("shoes") && has("nightShift")
          ? ""
          : "守住盐埠秘密达成常驻呼号结局，请程栖交过钥匙，本次带布条问鞋码",
      auditSlip:
        has("restitution") &&
        visited("knots") &&
        visited("stamps") &&
        has("receipt")
          ? ""
          : "曾为盐埠退费、请周姐拆票袋，本次核对铭牌和拓印",
      joinHands:
        witnesses.every(has) &&
        visited("shoes") &&
        visited("knots") &&
        visited("stamps")
          ? ""
          : "三条调查都曾请当事人作证，本次分别带证物拜访三人",
    };
    return (Object.keys(methods) as (keyof typeof methods)[]).map((id) => ({
      id,
      ...methods[id],
      reason: locks[id],
    }));
  }
  const routes = {
    homecoming: true,
    forwarding: visited("retrace"),
    keepsake: visited("callSign"),
    correction: visited("auditSlip"),
    relayBook: visited("joinHands"),
  };
  return (Object.keys(lastWords) as LastWord[])
    .filter((id) => routes[id])
    .map((id) => ({ id, label: lastWords[id], place: "写下回信", reason: "" }));
}

export function replayLetter(input: unknown): Finale | null {
  if (
    !input ||
    typeof input !== "object" ||
    !("memory" in input) ||
    !("steps" in input) ||
    !Array.isArray(input.memory) ||
    !Array.isArray(input.steps) ||
    input.steps.length > 4
  )
    return null;
  const { memory } = input;
  if (
    new Set(memory).size !== memory.length ||
    !memory.every((id) =>
      ["cot", "knot", "carbon", ...witnesses, "beacon", "restitution"].includes(
        id,
      ),
    )
  )
    return null;
  const state: Finale = { memory, steps: [] };
  return replayDecisions<Finale, Decision>(
    {
      choices: letterChoices,
      step: (current, id) => ({
        ...current,
        steps: [...current.steps, id as Finale["steps"][number]],
      }),
    },
    state,
    input.steps,
  );
}
