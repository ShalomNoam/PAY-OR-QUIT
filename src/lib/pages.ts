import type { Bi } from "./types";

const b = (en: string, he: string): Bi => ({ en, he });

/** Pages that belong to the project itself. They have their own top bar, so the demo header and chat stay hidden. */
export const PROJECT_PAGES = ["/intro", "/prd", "/video", "/problem", "/about"];
export const isProjectPage = (path: string) => PROJECT_PAGES.some((p) => path === p || path.startsWith(`${p}/`));

export const PROBLEM = {
  title: b("The problem", "הבעיה"),
  lead: b("Game teams can see when players leave. They cannot see why.", "צוותי משחק רואים מתי שחקנים עוזבים. הם לא רואים למה."),
  points: [
    {
      name: b("The data says when", "הנתונים אומרים מתי"),
      text: b("Retention charts show the drop on day 1, day 7 and day 30. They do not say whether it was the ads, the prices, a hard level or a bug.", "גרפים של שימור מראים את הירידה ביום 1, ביום 7 וביום 30. הם לא אומרים אם זה בגלל הפרסומות, המחירים, שלב קשה או באג."),
    },
    {
      name: b("The players say why", "השחקנים אומרים למה"),
      text: b("Many of them write it in the store, in their own words, often just before they uninstall. But there are thousands of reviews for every game, and they keep coming.", "רבים מהם כותבים את זה בחנות, במילים שלהם, הרבה פעמים רגע לפני שהם מוחקים. אבל לכל משחק יש אלפי ביקורות, וכל הזמן מגיעות עוד."),
    },
    {
      name: b("The simple tools miss it", "הכלים הפשוטים מפספסים"),
      text: b("A star rating shows how unhappy a player is, not why. Counting words cannot tell “no ads, love it” from a complaint. Reading by hand covers a few dozen reviews and cannot be repeated after every update.", "דירוג כוכבים מראה כמה שחקן לא מרוצה, לא למה. ספירת מילים לא מבדילה בין “no ads, love it” לבין תלונה. קריאה ידנית מכסה כמה עשרות ביקורות, ואי אפשר לחזור עליה אחרי כל עדכון."),
    },
  ],
  quoteNote: b("A real review from the data, one of the players who say they are leaving.", "ביקורת אמיתית מתוך הנתונים, של אחד השחקנים שכתבו שהם עוזבים."),
  answerTitle: b("What Pay or Quit does about it", "מה Pay or Quit עושה עם זה"),
  answer: b("It reads every public review, finds the players who say they are leaving and the reason they give, and turns that into a short list of what to change, with the reviews behind each action.", "הוא קורא כל ביקורת פומבית, מוצא את השחקנים שכותבים שהם עוזבים ואת הסיבה שהם נותנים, והופך את זה לרשימה קצרה של מה לשנות, עם הביקורות שמאחורי כל פעולה."),
  facts: b("{g} games, {r} reviews, {l} players who say they are leaving.", "{g} משחקים, {r} ביקורות, {l} שחקנים שכתבו שהם עוזבים."),
};

export const ABOUT = {
  title: b("About me", "עליי"),
  name: b("Noam Shalom", "נעם שלום"),
  lead: b(
    "I like finding where a process breaks, and then building the thing that fixes it. I don't stop at the slide: I write the spec, define what success looks like, and bring a working product to life.",
    "אני אוהב למצוא איפה תהליך נשבר, ואז לבנות את מה שמתקן אותו. אני לא עוצר במצגת: אני כותב אפיון, מגדיר איך נראית הצלחה, ומביא מוצר שעובד לידי ביטוי.",
  ),
  whyTitle: b("Why I built Pay or Quit", "למה בניתי את Pay or Quit"),
  why: b(
    "It shows how I work: start from a real problem, write a PRD, decide how to measure success, and ship a live product. This time the users are game teams, and the data is what players write in the stores.",
    "הוא מראה איך אני עובד: מתחילים מבעיה אמיתית, כותבים PRD, מחליטים איך מודדים הצלחה, ומעלים מוצר חי. הפעם המשתמשים הם צוותי משחק, והנתונים הם מה ששחקנים כותבים בחנויות.",
  ),
  journeyTitle: b("Background", "רקע"),
  journey: [
    { when: b("12/2025 – 04/2026", "12/2025 – 04/2026"), name: b("Product Management Intern, Tactivision", "מתמחה בניהול מוצר, Tactivision"), text: b("Mapped business and customer workflows, found gaps, and worked with the CEO, developers and technicians to turn them into solutions.", "מיפוי תהליכים עסקיים ותהליכי לקוח, איתור פערים, ועבודה עם המנכ״ל, המפתחים והטכנאים כדי להפוך אותם לפתרונות.") },
    { when: b("2022 – now", "2022 – היום"), name: b("Customer experience and digital support, MAX", "חוויית לקוח ותמיכה דיגיטלית, MAX"), text: b("Thousands of real conversations with customers, CRM workflows, and spotting recurring issues. Three years in sales before that.", "אלפי שיחות אמיתיות עם לקוחות, תהליכי CRM, וזיהוי בעיות שחוזרות על עצמן. לפני כן שלוש שנים במכירות.") },
    { when: b("2024 – 2027", "2024 – 2027"), name: b("B.A. Information Systems Management, Ono Academic College", "תואר ראשון בניהול מערכות מידע, הקריה האקדמית אונו"), text: b("Coursework in SAP ERP, SQL, Excel BI and systems analysis.", "קורסים ב־SAP ERP,‏ SQL,‏ Excel BI וניתוח מערכות.") },
    { when: b("2019 – 2022", "2019 – 2022"), name: b("Engine team lead, Israeli Air Force", "ראש צוות מנועים, חיל האוויר"), text: b("Led a technical team where precision and calm under pressure are not optional.", "הובלת צוות טכני, במקום שבו דיוק ושקט תחת לחץ הם לא אופציה.") },
  ],
  looking: b("I'm looking for a team where I can grow into product: close to users, close to data, and measured by outcomes.", "אני מחפש צוות שבו אוכל לצמוח לתפקיד מוצר: קרוב למשתמשים, קרוב לנתונים, ונמדד לפי תוצאות."),
  linkedin: "https://www.linkedin.com/in/noam-shalom-",
};
