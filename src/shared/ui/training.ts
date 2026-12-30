import { $ } from "./base";

export const training =
  new URLSearchParams(location.search).get("train") === "1";

export function trainingBar(board: HTMLElement, name: string, mode?: string) {
  let bar = document.querySelector<HTMLElement>(".modeBar");
  if (!bar) {
    bar = document.createElement("div");
    bar.className = "modeBar";
    board.before(bar);
  }
  const link = document.createElement("a");
  const params = new URLSearchParams();
  if (mode && !training) params.set("mode", mode);
  if (!training) params.set("train", "1");
  link.href = "?" + params;
  link.id = "training";
  link.textContent = training ? "返回正式局" : name + " ↗";
  bar.append(link);
  if (training) {
    $("#best").parentElement!.hidden = true;
    const tools = document.createElement("div");
    tools.className = "trainingTools modeBar";
    tools.innerHTML = "<strong>练习 · 不存档、不计纪录</strong>";
    bar.after(tools);
    if (!mode) bar.prepend(tools.firstElementChild!);
  }
}

export function speedControl() {
  if (!training) return () => 1;
  const speed = document.createElement("select");
  speed.setAttribute("aria-label", "练习速度");
  for (const scale of [0.5, 0.75, 1])
    speed.add(
      new Option(scale + " 倍速", String(scale), false, scale === 0.75),
    );
  let current = Number(speed.value);
  speed.onchange = () => {
    current = Number(speed.value);
    speed.blur();
  };
  $(".trainingTools").append(speed);
  return () => current;
}
