import { $ } from "../../shared/ui/base";
import type { page } from "../../shared/ui/game";
export function photoTools(
  ui: ReturnType<typeof page>,
  buttons: HTMLButtonElement[],
  side: number,
) {
  // A photo is a temporary skin. Only tile numbers belong in saved games.
  ui.board.insertAdjacentHTML(
    "afterend",
    `<div class="gameActions photoTools">
<button id="photo">选择图片</button><input id="photoFile" type="file" hidden accept="image/png,image/jpeg,image/webp">
<button id="original" hidden>看原图</button><button id="numbers" hidden>恢复数字</button>
</div>`,
  );
  const file = $<HTMLInputElement>("#photoFile");
  $("#photo").onclick = () => file.click();
  function showPhoto(url: string) {
    ui.board.classList.toggle("photo", !!url);
    ui.board.style.setProperty(
      "--picture",
      url ? 'url("' + url + '")' : "none",
    );
    $("#original").hidden = $("#numbers").hidden = !url;
    buttons.forEach((b, i) => {
      b.style.backgroundPosition =
        ((i % side) * 100) / (side - 1) +
        "% " +
        (Math.floor(i / side) * 100) / (side - 1) +
        "%";
    });
    $("#tip").textContent = url
      ? "图片仅在本页使用，不上传。按角标顺序还原。"
      : "点同一行或同一列的方块，移向空位。";
    $("#original").onclick = () => {
      ui.ask("原图", "右下角留空即可完成拼图。", { 返回: () => {} }, () =>
        $<HTMLDialogElement>("dialog").close(),
      );
      const img = new Image();
      img.src = url;
      img.alt = "拼图原图";
      img.style.width = "100%";
      $("dialog p").prepend(img);
    };
  }
  $("#numbers").onclick = () => showPhoto("");
  file.onchange = async () => {
    const photo = file.files?.[0];
    if (!photo) return;
    file.value = "";
    const choose = $<HTMLButtonElement>("#photo");
    choose.disabled = true;
    let img: ImageBitmap | undefined;
    try {
      img = await createImageBitmap(photo);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 900;
      const w = Math.min(img.width, img.height);
      canvas
        .getContext("2d")!
        .drawImage(
          img,
          (img.width - w) / 2,
          (img.height - w) / 2,
          w,
          w,
          0,
          0,
          900,
          900,
        );
      showPhoto(canvas.toDataURL("image/jpeg", 0.9));
    } catch {
      $("#tip").textContent = "图片无法读取，请重新选择。";
    } finally {
      img?.close();
      choose.disabled = false;
    }
  };
}
