import type { Bi, Complaint, Idea } from "./types";

/** Test ideas written by hand. Used until the model has written one for this game and this reason. */
type T = Omit<Idea, "complaint">;
const D7: Bi = { en: "D7 retention", he: "שימור ביום 7 (D7)" };
const ARPDAU: Bi = { en: "Revenue per daily active user", he: "הכנסה למשתמש פעיל ביום (ARPDAU)" };
const up = (en: string, he: string): Bi => ({ en, he });

const IDEAS: Record<Exclude<Complaint, "other">, T> = {
  forced_ads: {
    change: up("Cap forced ads per session, and move the rest to rewarded ads the player chooses to watch.", "להגביל את מספר הפרסומות הכפויות בכל סשן, ולהעביר את היתר לפרסומות מתגמלות שהשחקן בוחר לצפות בהן."),
    primary: D7,
    guardrail: up("Ad revenue per daily active user", "הכנסה מפרסומות למשתמש פעיל ביום"),
  },
  pay_to_win: {
    change: up("Match players by power level as well as progress, so paid strength meets paid strength.", "להתאים יריבים לפי עוצמה ולא רק לפי התקדמות, כך ששחקנים שקנו כוח יפגשו שחקנים דומים."),
    primary: D7,
    guardrail: up("Revenue per paying user", "הכנסה למשתמש משלם"),
  },
  paywall_level: {
    change: up("After several failed attempts on one level, give a free booster instead of a purchase offer.", "אחרי כמה ניסיונות כושלים באותו שלב, לתת חיזוק חינמי במקום הצעת רכישה."),
    primary: up("Share of players still active 7 days after the hard level", "שיעור השחקנים שעדיין פעילים 7 ימים אחרי השלב הקשה"),
    guardrail: up("Booster revenue per daily active user", "הכנסה מחיזוקים למשתמש פעיל ביום"),
  },
  aggressive_offers: {
    change: up("Show at most one offer when the game opens, and keep the rest in the shop with a small badge.", "להציג לכל היותר הצעה אחת בפתיחת המשחק, ולהשאיר את היתר בחנות עם סימון קטן."),
    primary: up("Sessions per player per week", "סשנים לשחקן בשבוע"),
    guardrail: ARPDAU,
  },
  prices: {
    change: up("Add a low-priced starter pack with a clear list of what is inside.", "להוסיף חבילת פתיחה במחיר נמוך, עם פירוט ברור של מה שיש בה."),
    primary: up("Share of players who make a first purchase", "שיעור השחקנים שמבצעים רכישה ראשונה"),
    guardrail: ARPDAU,
  },
  energy_timers: {
    change: up("Give unlimited play for the first 20 minutes of each day, then return to normal energy.", "לתת משחק ללא הגבלה ב-20 הדקות הראשונות של כל יום, ואז לחזור לאנרגיה הרגילה."),
    primary: D7,
    guardrail: up("Energy refill revenue per daily active user", "הכנסה ממילוי אנרגיה למשתמש פעיל ביום"),
  },
  lost_purchase: {
    change: up("Check every purchase when the game opens, and deliver missing items automatically with a short message.", "לבדוק כל רכישה בפתיחת המשחק, ולהשלים אוטומטית פריטים חסרים עם הודעה קצרה."),
    primary: up("Repeat purchase rate within 30 days", "שיעור הרכישות החוזרות תוך 30 יום"),
    guardrail: up("Refund rate", "שיעור ההחזרים"),
  },
  difficulty_spike: {
    change: up("Smooth the levels with the highest quit rate, and ease the next try after a close loss.", "לרכך את השלבים עם שיעור הנטישה הגבוה ביותר, ולהקל על הניסיון הבא אחרי הפסד צמוד."),
    primary: D7,
    guardrail: up("Booster revenue per daily active user", "הכנסה מחיזוקים למשתמש פעיל ביום"),
  },
  boring_repetitive: {
    change: up("Offer a daily challenge with a different rule each day.", "להציע אתגר יומי עם חוק אחר בכל יום."),
    primary: up("D30 retention", "שימור ביום 30 (D30)"),
    guardrail: ARPDAU,
  },
  bugs_crashes: {
    change: up("Save progress after every level, and release updates to a small group before everyone else.", "לשמור התקדמות אחרי כל שלב, ולשחרר עדכונים לקבוצה קטנה לפני כולם."),
    primary: up("Crash-free sessions", "סשנים ללא קריסה"),
    guardrail: up("App load time", "זמן הטעינה של האפליקציה"),
  },
  matchmaking: {
    change: up("Narrow the allowed strength gap, and show each player's level before the match.", "לצמצם את פער העוצמה המותר, ולהציג את הרמה של כל שחקן לפני המשחק."),
    primary: D7,
    guardrail: up("Match waiting time", "זמן ההמתנה ליריב"),
  },
  content_drought: {
    change: up("Open a rotating event for players who finished the current content.", "לפתוח אירוע מתחלף לשחקנים שסיימו את התוכן הקיים."),
    primary: up("D30 retention", "שימור ביום 30 (D30)"),
    guardrail: ARPDAU,
  },
};

export const ideaTemplate = (complaint: Complaint): Idea | null => (complaint === "other" ? null : { complaint, ...IDEAS[complaint] });
