const terminal = (j) => ["已取消", "已交付"].includes(j.status);
function prepare(db, prior, goal, team, project) {
  const mention = goal.match(/^[@＠]([^\s:：,，]+)[\s:：,，]+(.+)$/s);
  let target;
  if (mention) {
    const hits = team.filter(
      (m) => m.name.toLowerCase() === mention[1].toLowerCase(),
    );
    if (hits.length !== 1) throw Error("请 @ 群内唯一的成员名");
    target = hits[0].id;
  }
  const floor = prior?.contextStart || 0;
  const ids = (prior?.messages || [])
    .slice(floor)
    .map((x) => x.flow)
    .filter(Boolean);
  const history = db
    .jobs()
    .filter(
      (x) =>
        x.thread === prior?.id &&
        ids.includes(x.id) &&
        x.project === project &&
        x.status !== "已取消",
    );
  const previous = history[0];
  const amend =
    /^(补充|更正|改为|改成|调整为|取消上条，)/.test(goal) &&
    previous &&
    !terminal(previous);
  const revision =
    previous &&
    /^(补充|更正|改为|改成|调整为|再改|把刚才|在此基础|继续修改)/.test(goal);
  const merged = amend ? previous.goal + "\n最新要求（优先）：" + goal : goal;
  if (merged.length > 4000) throw Error("补充后超过 4000 字，请合并需求");
  const forced =
    revision && ["code", "checklist"].includes(previous.format)
      ? previous.format
      : null;
  return {
    target,
    goal: merged,
    forced,
    replaces: amend ? previous.id : null,
    parents: history
      .filter((j) => !amend || j !== previous)
      .slice(0, 3)
      .reverse()
      .map((j) => j.id),
  };
}
function history(j, jobs) {
  return (j.parents || [])
    .map((id) =>
      jobs.find(
        (a) =>
          a.id === id &&
          a.thread === j.thread &&
          a.project === j.project &&
          a.status === "已交付",
      ),
    )
    .filter(Boolean)
    .map((a) => [
      a.goal.slice(0, 900),
      a.steps.at(-1).text.slice(0, 2200),
      j.format === "code" && a.format === "code"
        ? a.steps[1].source?.slice(0, 3000)
        : undefined,
    ]);
}
function ready(j, jobs) {
  return !j.parents?.some((id) =>
    jobs.some((x) => x.id === id && !terminal(x)),
  );
}
function route(j, text) {
  if (j.format !== "markdown") return false;
  let x;
  try {
    x = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
  } catch {
    return false;
  }
  if (x.mode === "reply" && typeof x.answer === "string" && x.answer.trim()) {
    j.steps.splice(1);
    j.chat = true;
    j.route = "reply";
    j.steps[0].name = "回复";
    return x.answer.trim();
  }
  const pick = (key) =>
    Object.keys(j.roster)
      .sort()
      .find((id, i) => "M" + (i + 1) === key);
  if (
    x.mode === "solo" &&
    pick(x.author) &&
    typeof x.plan === "string" &&
    x.plan.trim()
  ) {
    j.steps.splice(1, 3, { id: pick(x.author), name: "答复" });
    j.chat = true;
    j.route = "solo";
    return x.plan.trim();
  }
  if (
    x.mode === "team" &&
    pick(x.author) &&
    pick(x.reviewer) &&
    pick(x.author) !== pick(x.reviewer) &&
    typeof x.plan === "string" &&
    x.plan.trim() &&
    typeof x.why === "string" &&
    x.why.trim()
  ) {
    const seen = new Set([pick(x.author), pick(x.reviewer)]);
    const extras = [];
    for (const part of Array.isArray(x.parts) ? x.parts.slice(0, 3) : []) {
      const id = pick(part?.member);
      if (
        !id ||
        seen.has(id) ||
        typeof part.task !== "string" ||
        !part.task.trim()
      )
        continue;
      seen.add(id);
      extras.push({
        id,
        name: "协作" + (extras.length + 1),
        task: part.task.slice(0, 600),
      });
    }
    j.steps[1].id = pick(x.author);
    j.steps[2].id = pick(x.reviewer);
    j.steps.splice(2, 0, ...extras);
    j.route = "team";
    j.reason = x.why.slice(0, 250);
    return x.plan.trim();
  }
  return false;
}
function rework(j, s, text) {
  if (s.name !== "审查" || !/^退回[：:]/.test(text) || j.format === "code")
    return false;
  if (j.revised) throw Error("复审未通过");
  const author = j.steps.find((x) => x.name === "执行");
  j.revised = true;
  j.steps.splice(
    j.steps.indexOf(s) + 1,
    0,
    { id: author.id, name: "修订" },
    { id: s.id, name: "复审" },
  );
  return true;
}
module.exports = { prepare, history, ready, route, rework };
