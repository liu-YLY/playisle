const mode = new URLSearchParams(location.search).get("mode");
if (mode === "daily" || mode === "daily-hard")
  void import("./daily-page").then(({ startDaily }) => startDaily(mode));
else void import("./match-page");
