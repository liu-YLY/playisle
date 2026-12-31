import { side } from "./rules";
import "./style.css";

export function gomokuBoard(board: HTMLElement, put: (at: number) => void) {
  const dots = Array.from({ length: side * side }, (_, at) => {
    const button = document.createElement("button");
    const x = at % side;
    const y = Math.floor(at / side);
    if (([3, 11].includes(x) && [3, 11].includes(y)) || at === 112)
      button.className = "star";
    button.onclick = () => put(at);
    button.setAttribute("aria-label", `第 ${y + 1} 行第 ${x + 1} 列`);
    board.append(button);
    return button;
  });

  function draw(
    moves: number[],
    locked: boolean,
    numbers = false,
    won: number[] = [],
  ) {
    board.dataset.turn = moves.length % 2 ? "white" : "black";
    dots.forEach((button, at) => {
      const n = moves.indexOf(at);
      button.disabled = locked || n >= 0;
      button.innerHTML =
        n < 0
          ? ""
          : `<span class="${n % 2 ? "white" : "black"} ${n === moves.length - 1 ? "last" : ""} ${won.includes(at) ? "won" : ""}">${numbers ? n + 1 : ""}</span>`;
    });
  }

  return { dots, draw };
}
