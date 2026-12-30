import { $, read } from "./base";
import { writePreference } from "../../platform/storage/local";

const choices = [3, 5, 10] as const;
type Seconds = (typeof choices)[number];

export function thinkingControl(onChange: () => void) {
  const stored = read<unknown>("aiSeconds", 3);
  let seconds = choices.find((value) => value === stored) ?? 3;
  const label = document.createElement("label");
  label.textContent = "思考上限 ";
  const select = document.createElement("select");
  select.id = "thinkingTime";
  for (const value of choices)
    select.add(
      new Option(`${value} 秒`, String(value), false, value === seconds),
    );
  select.onchange = () => {
    seconds = Number(select.value) as Seconds;
    writePreference("aiSeconds", seconds);
    onChange();
  };
  label.append(select);
  $(".matchSettings").append(label);
  return {
    // Leave time for the existing move delay, Worker start and delivering the move.
    engineMs: () => seconds * 1000 - 700,
    turnMs: () => seconds * 1000 - 50,
  };
}
