if (new URLSearchParams(location.search).get("mode") === "daily")
  void import("./daily-page");
else void import("./match-page");
