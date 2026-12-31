import type { LastWord } from "./finale.ts";

// Each fragment follows from an ending itself, even when an old save
// no longer has the visits that led to it.
export const fragments = {
  stub: {
    source: "correction",
    label: "免票存根",
    detail: "03:40，急送幼童。票钱一栏空着，背面压着第十二格的斜线。",
    missing: "沿盐埠退费记录查清那张免票，申请更正。",
  },
  window: {
    source: "forwarding",
    label: "退信上的两扇窗",
    detail: "你问背你回家的人到家没有。母亲画了两扇亮窗，窗下各系一个歪结。",
    missing: "走访家、跳板和退信抽屉，把退信寄给自己。",
  },
  cloth: {
    source: "homecoming",
    label: "门后的鞋袋",
    detail: "三十七码半和三十八码各一双。大鞋的布袢上，母亲缝了一个「程」字。",
    missing: "留在灶间，陪母亲吃完面。",
  },
  shift: {
    source: "relayBook",
    label: "并排的两行字",
    detail:
      "第十二格里，守床和送人都写了十五分钟。两页用一根线系好，线头有两个歪结。",
    missing: "请三位证人到床边，让两位当事人分别落笔。",
  },
  air: {
    source: "keepsake",
    label: "程栖的口述",
    detail:
      "你还记得抹音前的那句话。「我穿走了她给的三十八码。抱你离船时，我看过表，三点四十。」",
    missing: "守住盐埠呼号的秘密，和程栖私下通话，送还录音。",
  },
} as const satisfies Record<
  string,
  { source: LastWord; label: string; detail: string; missing: string }
>;
export type Fragment = keyof typeof fragments;
export const pieces = Object.keys(fragments) as Fragment[];
export function completeSet(records: readonly string[]) {
  return pieces.every((id) => records.includes(fragments[id].source));
}

const findings = [
  {
    pair: ["cloth", "air"],
    title: "鞋是谁穿走的",
    text: "三十八码的布袢正好扣住程栖的脚。母亲把鞋让给她，自己赤脚跑回去接了她的床。那两串脚步，一串向海，一串往病房。",
  },
  {
    pair: ["air", "stub"],
    title: "三点四十，谁离了船",
    text: "程栖看表时，免票刚刚开出。她抱走的孩子就是你。渡运站认了这趟急送，查班的人却在她的名字旁划了一道。",
  },
  {
    pair: ["stub", "shift"],
    title: "被划掉的一班",
    text: "票根上的斜线能接回第十二格。把两页并排摊开，原来守床和送人同时开始，三点五十五同时交班。只算一人，另一人的十五分钟就凭空消失了。",
  },
  {
    pair: ["shift", "window"],
    title: "两个结，两扇窗",
    text: "把信贴到灯前，线头正落在两扇窗下。你小时候每等到一人回来就打一个结。母亲说，你总要等两扇窗都亮了才肯睡。",
  },
] as const;
export function reconstruction(steps: string[]) {
  const known = deductions(steps);
  return findings.filter((f) => known.includes(f));
}

const guesses = [
  {
    id: "extraBoat",
    label: "第十三班船离港",
    reason: "周姐只报过十二个班次。最后一下很轻，绳子通往学校。",
  },
  { id: "answer", label: "两边都有人接手了", reason: "" },
  {
    id: "erase",
    label: "要注销一张欠费票",
    reason: "免票不用追缴。再看两行字上的时间，最后一声落在什么时候？",
  },
];
export const truth = {
  title: "等两扇窗都亮",
  text: "第十三响把交接的消息送到学校，母亲回拉了一下，报了平安。你在第十二格旁补了一行小字：「03:55，程栖送我上岸，母亲替她守床。」纸背还有一行歪字，跟第十三封信上的一模一样。那是你写的：「谁来接她们？」\n\n今晚你第一次提前到学校接班。程栖换好鞋，挽着母亲走上旧堤。你守在九号床边，看着一扇窗亮了。过了一会儿，另一扇也亮了。\n\n你把线打了两个结，在信背面回了四个字：「都到家了。」",
};
export const seal = {
  id: "bothLights",
  label: "把回执缝进换班簿",
  place: "九号夜渡",
} as const;
export function deductions(steps: string[]) {
  return Array.from(
    { length: Math.min(4, Math.floor(steps.length / 2)) },
    (_, i) =>
      findings.find(({ pair }) =>
        pair.every((id) => id === steps[i * 2] || id === steps[i * 2 + 1]),
      )!,
  );
}

export function weaveChoices(steps: string[]) {
  if (steps.length === 9) return [seal];
  if (steps.length === 8)
    return guesses.map((item) => ({ ...item, place: "第十三响" }));
  const solved = deductions(steps);
  const pending = steps.length % 2 ? steps.at(-1) : undefined;
  return pieces
    .filter((id) =>
      findings.some(
        (f) => !solved.includes(f) && f.pair.some((key) => key === id),
      ),
    )
    .map((id) => {
      const item = fragments[id];
      if (id === pending)
        return { id, label: "放回" + item.label, place: "换一份材料" };
      const pair = findings.find((f) =>
        f.pair.every((key) => key === id || key === pending),
      );
      let reason = "";
      if (pending) {
        if (!pair) {
          const hints = {
            cloth: "谁提到穿走了三十八码的鞋？",
            window: "还有什么东西也打了两个歪结？",
            air: "留意程栖说的鞋码和离船时刻。",
            stub: "核对开票的时刻，或背面的格号。",
            shift: "找另一处第十二格，或同样的线结。",
          };
          reason = "这两份材料没有共同的记号。" + hints[pending as Fragment];
        } else if (solved.includes(pair))
          reason = "已经核过这两份了，换个细节再试。";
      }
      return { id, label: item.label, place: item.detail, reason };
    });
}

export function weaveScene(steps: string[]) {
  const notes = deductions(steps);
  const last = notes.at(-1);
  const selected =
    steps.length % 2 && steps.length < 8
      ? fragments[steps.at(-1) as Fragment]
      : undefined;
  const current = "最后一页 · 已核实 " + notes.length + " / 4";
  if (steps.length === 9)
    return {
      current,
      title: "第十三声是回执",
      text: "周姐拉过十二下报班绳。03:55，调度员又轻轻拉了一下，告诉学校替班人到了。程栖记得，病房里的母亲也扯了一下绳尾。两道浅痕叠在同一格里。你这才摸到纸背的小凸棱。那是母亲从另一头回的一声。",
      note: "名册上缺了一格，岸上和船上却一直有人。",
    };
  if (steps.length === 8)
    return {
      current,
      title: "第十三响在等什么？",
      text: last!.text,
      note: "十二道重印后还有一道浅痕。调度员说，最后一下是他拉的，绳子通到学校。那一声要告诉对岸什么？",
    };
  if (selected)
    return {
      current,
      title: selected.label,
      text: selected.detail,
      note: "再选一份有共同细节的材料，也可以先放回。",
    };
  return {
    current,
    title: last?.title ?? "把五份材料摊在灯下",
    text:
      last?.text ??
      "你把鞋袋、口述、票根、换班簿和退信放到一起。灯光下，有些记号在另一页又出现了一次。",
    note: "选两份材料互证，顺序不限。同一份可以用在不同的比对里。",
  };
}
