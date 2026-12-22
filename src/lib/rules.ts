import type { Classification, Complaint, Review } from "./types";

/**
 * Keyword classifier. It exists so the app can run on real reviews before an
 * Anthropic key is connected. Reports built with it are marked engine: "rules"
 * and the UI labels them as a preview. It never mixes with AI labels.
 */
const RULES: [Complaint, RegExp][] = [
  ["forced_ads", /\b(ads?|advert\w*|commercials?)\b/i],
  ["pay_to_win", /pay[\s-]*(to|2)[\s-]*(win|play|progress)|\bp2w\b|money grab|cash grab|money hungry|greed\w*|(have|need|forced|force you|want you) to (pay|spend|buy)|spend (real )?money/i],
  ["paywall_level", /pay ?wall|(can'?t|cannot|impossible to) (pass|beat|get past|win)[^.]{0,50}(without|unless)[^.]{0,30}(pay|buy|spend|purchas)/i],
  ["aggressive_offers", /pop[\s-]?ups?|(constant|endless|non[\s-]?stop|too many)[^.]{0,20}(offers?|promos?|deals)|push(ing|y)[^.]{0,20}(purchase|buy|offers?)/i],
  ["prices", /expensive|over ?priced|pric(es?|ey|ing)\b|costs? too much|too much money|rip ?off/i],
  ["energy_timers", /\benergy\b|(wait|waiting) (hours|forever|for lives|\d+)|out of lives|more lives|\btimers?\b/i],
  ["lost_purchase", /refund|(didn'?t|never|did not) (get|receive|credit)[^.]{0,40}(purchase|paid|coins|gems|gold|bought|items?)|(paid|purchased|bought)[^.]{0,50}(never|didn'?t|not) (get|receiv|got|work)|charged me|stole my/i],
  ["difficulty_spike", /too (hard|difficult)|impossible|(levels?|game)[^.]{0,25}(harder|hard|rigged)|\brigged\b|unwinnable|unbeatable/i],
  ["boring_repetitive", /boring|repetitive|repetitious|same (thing|levels?|stuff) over|monotonous|tedious/i],
  ["bugs_crashes", /\bbugs?\b|buggy|crash\w*|glitch\w*|freez\w*|froze|won'?t (load|open|start|let me)|(not|stopped) (working|loading)|lag(s|gy|ging)?\b|black screen|kicks? me out|lost (all )?my progress|connection (error|issue)/i],
  ["matchmaking", /match ?making|unfair match|\bbots?\b|against (players|people|teams)[^.]{0,30}(higher|stronger)|cheat(er|ers|ing)\b|hackers?/i],
  ["content_drought", /no new (levels|content|events)|(need|want)s? (more|new) (levels|content|events)|ran out of levels|nothing (new|left) to do/i],
];
const QUIT = /uninstall\w*|delet(e|ed|ing) (the|this|it|app|game|and)|\bdeleted\b|deleting|(i'?m|i am|am|so) done|done with (this|it|the)|(quit|quitting|stopped|stop) (playing|this|the)|\bi quit\b|no longer play|(won'?t|will not|not going to|never) (be )?(play|playing)( it| this)?( again| any ?more)?|not playing any ?more|removed? (the|this|it)\b|goodbye|last straw/i;

function snippet(text: string, m: RegExpExecArray) {
  const start = Math.max(text.slice(0, m.index).search(/[^.!?\n]*$/), 0);
  const rest = text.slice(m.index).search(/[.!?\n]/);
  const end = rest < 0 ? text.length : m.index + rest + 1;
  const s = text.slice(start, end).trim();
  return s.length <= 180 ? s : text.slice(Math.max(m.index - 60, 0), m.index + 100).trim();
}

export function classifyByRules(r: Review): Classification {
  const complaints: Complaint[] = [];
  let evidence = "";
  const quit = QUIT.exec(r.text);
  if (r.score <= 3) {
    for (const [c, re] of RULES) {
      const m = re.exec(r.text);
      if (!m) continue;
      if (c === "forced_ads" && /\b(no|without|zero|not many|few) ads\b/i.test(r.text)) continue;
      complaints.push(c);
      evidence ||= snippet(r.text, m);
    }
  }
  const sentiment = r.score <= 2 ? "negative" : r.score === 3 ? (complaints.length ? "negative" : "neutral") : "positive";
  if (sentiment === "negative" && !complaints.length && r.text.split(/\s+/).length >= 6) complaints.push("other");
  const quit_signal = sentiment === "negative" && !!quit;
  if (quit_signal) evidence ||= snippet(r.text, quit!);
  return { reviewId: r.id, sentiment, complaints, quit_signal, intensity: quit_signal ? 3 : r.score === 1 ? 2 : 1, evidence, engine: "rules" };
}
