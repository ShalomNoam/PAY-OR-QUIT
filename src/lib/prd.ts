import type { Bi } from "./types";

/** The product requirements document, in the same order as the PRD of the author's earlier project. */
const b = (en: string, he: string): Bi => ({ en, he });

export type Req = { id: string; text: Bi };
export type Question = { q: Bi; why: Bi };

export const PRD = {
  title: b("Product Requirements Document (PRD)", "מסמך אפיון (PRD)"),
  why: {
    title: b("Why have AI read the reviews, and not something simpler?", "למה AI שקורא ביקורות, ולא פתרון פשוט יותר?"),
    sub: b("Alternatives considered", "אלטרנטיבות שנשקלו"),
    intro: b("In the initial thinking, three simpler alternatives were considered:", "בתהליך החשיבה הראשוני נשקלו שלוש חלופות פשוטות יותר:"),
    options: [
      { name: b("Star ratings", "דירוג הכוכבים"), text: b("Free and instant, but a rating says how unhappy players are, not why, and not whether they are leaving. A one-star review about ads and a one-star review about crashes look exactly the same.", "חינמי ומיידי, אבל דירוג אומר כמה השחקנים לא מרוצים, לא למה ולא אם הם עוזבים. ביקורת של כוכב אחד על פרסומות וביקורת של כוכב אחד על קריסות נראות בדיוק אותו דבר.") },
      { name: b("Keyword counting", "ספירת מילות מפתח"), text: b("Counts words such as “ads” or “crash”. Fast and cheap, and the project still uses it when no AI key is connected. But it cannot tell “no ads, love it” from a complaint, misses indirect wording such as “it was fun while it lasted”, and cannot tell whether the writer is leaving.", "סופרת מילים כמו “ads” או “crash”. מהירה וזולה, והפרויקט עדיין משתמש בה כשלא מחובר מפתח AI. אבל היא לא מבדילה בין “no ads, love it” לבין תלונה, מפספסת ניסוח עקיף כמו “it was fun while it lasted”, ולא יודעת אם הכותב עוזב.") },
      { name: b("Reading reviews by hand", "קריאה ידנית של ביקורות"), text: b("Accurate, but one person reads a few dozen reviews, not 50,000, tends to remember the loudest ones, and cannot repeat the work after every update.", "מדויקת, אבל אדם אחד קורא כמה עשרות ביקורות ולא 50,000, נוטה לזכור את הקולניות שבהן, ולא יכול לחזור על העבודה אחרי כל עדכון.") },
    ],
    choice: b("So the full solution was chosen: a fast model reads every review and labels the reason and whether the writer is leaving, a stronger model checks every review marked as leaving, and all the numbers are counted in code, not by a model. This gives the depth of reading by hand at the scale of keyword counting, and every number can be traced back to the reviews behind it.", "לכן נבחר הפתרון המלא: מודל מהיר קורא כל ביקורת ומסווג את הסיבה ואת זה שהכותב עוזב, מודל חזק יותר בודק כל ביקורת שסומנה כעזיבה, וכל המספרים נספרים בקוד ולא על ידי מודל. כך מקבלים את העומק של קריאה ידנית בהיקף של ספירת מילים, וכל מספר אפשר להחזיר לביקורות שמאחוריו."),
  },
  part1: b("1. Product Requirements Document (PRD)", "1. מסמך אפיון (PRD)"),
  stage1: {
    title: b("Stage 1 — What we build and why", "שלב 1 — מה בונים ולמה"),
    what: b("A product called Pay or Quit: a tool that reads public store reviews of mobile games and shows why players say they are leaving, how many give each reason, and what a game team could do about it. Every number leads back to the players behind it: each dot is one player, and pressing it opens what they wrote.", "מוצר בשם Pay or Quit: כלי שקורא ביקורות ציבוריות על משחקי מובייל מהחנויות, ומראה למה שחקנים אומרים שהם עוזבים, כמה נותנים כל סיבה ומה צוות המשחק יכול לעשות בנושא. כל מספר מוביל לשחקנים שמאחוריו: כל נקודה היא שחקן אחד, ולחיצה עליה פותחת את מה שהוא כתב."),
    whyIntro: b("Today, a product or monetization manager who wants to know why players leave has two poor options:", "כיום, מנהל מוצר או מוניטיזציה שרוצה לדעת למה שחקנים עוזבים נאלץ לבחור באחת משתי דרכים גרועות:"),
    whyList: [
      { name: b("Retention dashboards", "דשבורדים של שימור"), text: b("show how many players left and when, but not why. The team is left to guess the cause.", "מראים כמה שחקנים עזבו ומתי, אבל לא למה. הצוות נשאר לנחש את הסיבה.") },
      { name: b("Reading reviews", "קריאת ביקורות"), text: b("shows why, but covers a small and unrepresentative sample, and the conclusion depends on who read it.", "מראה למה, אבל מכסה מדגם קטן ולא מייצג, והמסקנה תלויה במי שקרא.") },
    ],
    goal: b("The goal of Pay or Quit is to turn thousands of reviews into a short answer that can be checked: the main reasons players give for leaving, and up to three concrete actions for each game, within a minute and with nothing to upload.", "המטרה של Pay or Quit היא להפוך אלפי ביקורות לתשובה קצרה שאפשר לבדוק: הסיבות העיקריות שהשחקנים נותנים לעזיבה, ועד שלוש פעולות קונקרטיות לכל משחק, תוך דקה ובלי להעלות שום דבר."),
    usersIntro: b("In this version there is one main audience: a person at a mobile game studio who decides what the game changes next. This can be:", "בגרסה זו קיים קהל יעד אחד: מי שאחראי בסטודיו למשחקי מובייל להחליט מה משתנים במשחק בהמשך. זה יכול להיות:"),
    users: [
      { name: b("Product manager", "מנהל מוצר"), text: b("focuses on the main reason and on what to do first.", "מתמקד בסיבה העיקרית ובמה לעשות קודם.") },
      { name: b("Monetization manager", "מנהל מוניטיזציה"), text: b("focuses on how much of the leaving is about ads and payments, and on what must not fall, such as revenue per player.", "מתמקד בכמה מהעזיבה קשורה לפרסומות ולתשלומים, ובמה שאסור שירד, כמו הכנסה לשחקן.") },
      { name: b("Producer or team lead", "מפיק או ראש צוות"), text: b("focuses on the specific bugs, events and levels players name, to put them on the roadmap.", "מתמקד בתקלות, באירועים ובשלבים הספציפיים שהשחקנים מזכירים, כדי להכניס אותם לתוכנית העבודה.") },
    ],
    assumptions: b("The three share the same flow and the same data. They differ in which part of the page they read, not in the product they need. So one product serves all three, not three separate screens.", "שלושתם חולקים את אותו פלואו ואת אותם נתונים. ההבדל ביניהם הוא באיזה חלק של הדף הם קוראים, לא בדרישה למוצר שונה. לכן מוצר אחד משרת את שלושתם, ולא שלושה מסכים נפרדים."),
    mvpIntro: b("In the current version (MVP):", "בגרסה הנוכחית (MVP):"),
    mvp: [
      b("Public reviews only, in English, from the US Google Play and App Store.", "ביקורות ציבוריות בלבד, באנגלית, מ-Google Play ומ-App Store בארה״ב."),
      b("Up to 2,000 newest reviews per game in the library: 1,600 from Google Play and up to 400 from the App Store.", "עד 2,000 הביקורות החדשות ביותר לכל משחק בספרייה: 1,600 מ-Google Play ועד 400 מ-App Store."),
      b("26 games: 11 Zynga games and 15 competitors. Visitors can add more from the stores.", "26 משחקים: 11 של Zynga ו-15 של מתחרים. מבקרים יכולים להוסיף עוד מהחנויות."),
      b("A fixed list of 13 reasons, grouped into 4 topics: ads, payments, the game itself and bugs.", "רשימה קבועה של 13 סיבות, בארבעה נושאים: פרסומות, תשלומים, המשחק עצמו ותקלות."),
      b("A player counts as leaving only when they say so in the review. This is what players say, not measured churn.", "שחקן נחשב עוזב רק כשהוא כותב את זה בביקורת. זה מה ששחקנים אומרים, לא נטישה שנמדדה."),
      b("English and Hebrew on every screen.", "אנגלית ועברית בכל מסך."),
    ],
    later: b("Later on there may be a business need for more countries and languages, a fixed time window, or the studio's own data, but this is left for a future version.", "יתכן שבהמשך יתברר צורך עסקי במדינות ושפות נוספות, בחלון זמן קבוע או בנתונים של הסטודיו עצמו, אך זה נדחה לגרסה עתידית."),
    metricNote: b("(Not defined by a business side, but needed to focus the product)", "(לא הוגדר רשמית על ידי הצד העסקי, אך נדרש לצורך מיקוד המוצר)"),
    metric: b("Success is measured by whether a first-time visitor can name a game's main reason for leaving and one concrete action within 60 seconds of opening the link. Secondary measures: agreement between the fast model and a stronger model on a sample of reviews (measured at about 93% on 1,000 reviews), and that every action rests on at least 3 different players.", "הצלחה נמדדת בכך שמבקר שנכנס בפעם הראשונה יכול לומר מה הסיבה העיקרית לעזיבה ממשחק, ופעולה קונקרטית אחת, תוך 60 שניות מפתיחת הקישור. מדדים משניים: הסכמה בין המודל המהיר למודל חזק יותר על מדגם ביקורות (נמדדה כ-93% על 1,000 ביקורות), וכל פעולה נשענת על 3 שחקנים שונים לפחות."),
  },
  flow: {
    title: b("Flowchart", "תרשים זרימה"),
    steps: [
      { t: b("Collect reviews", "איסוף ביקורות"), d: b("The newest public reviews from both stores.", "הביקורות הציבוריות החדשות ביותר משתי החנויות.") },
      { t: b("Label", "סיווג"), d: b("A fast model gives each review its reasons and whether the writer is leaving.", "מודל מהיר מסמן לכל ביקורת את הסיבות, ואם הכותב עוזב.") },
      { t: b("Check leaving", "בדיקת העזיבה"), d: b("A stronger model checks every review marked as leaving.", "מודל חזק יותר בודק כל ביקורת שסומנה כעזיבה.") },
      { t: b("Count in code", "ספירה בקוד"), d: b("Shares, topics and comparisons, with no model involved.", "אחוזים, נושאים והשוואות, בלי מודל.") },
      { t: b("Show", "הצגה"), d: b("Each leaving player is one dot, grouped by reason.", "כל שחקן שעוזב הוא נקודה, לפי הסיבה שלו.") },
      { t: b("What to do", "מה לעשות"), d: b("Up to 3 actions per game, with the reviews behind them.", "עד 3 פעולות לכל משחק, עם הביקורות שמאחוריהן.") },
    ],
    loop: b("“Check new reviews” fetches the latest 100 reviews and returns to Step 02.", "“לבדוק ביקורות חדשות” מביא את 100 הביקורות האחרונות וחוזר לשלב 02."),
  },
  stage2: {
    title: b("Stage 2 — The core flow", "שלב 2 — הפלואו המרכזי"),
    base: b("Base assumption for the whole flow: every game has one report, built once and served from cache. A visitor never waits for a model to read the library.", "הנחת יסוד לכל הפלואו: לכל משחק יש דוח אחד, שנבנה פעם אחת ונשמר. מבקר אף פעם לא מחכה שמודל יקרא את הספרייה."),
    steps: [
      { name: b("Opening", "פתיחה"), text: b("the demo opens with a page that tells the story in four scroll steps: one player who left, all the players who say they are leaving, sorted by reason, the four topics, and Zynga next to its competitors.", "הדמו נפתח בעמוד שמספר את הסיפור בארבעה שלבי גלילה: שחקן אחד שעזב, כל מי שכתבו שהם עוזבים, לפי הסיבה, ארבעת הנושאים, ו-Zynga מול המתחרים.") },
      { name: b("Choosing a game", "בחירת משחק"), text: b("from the list, filtered by All, Zynga or Competitors, or by search. A game that is not in the library can be added from the stores.", "מהרשימה, עם סינון לכל המשחקים, Zynga או מתחרים, או בחיפוש. משחק שלא נמצא בספרייה אפשר להוסיף מהחנויות.") },
      { name: b("Game page", "דף משחק"), text: b("the main reason and its share of the players who are leaving, one real quote, and the players as dots by reason.", "הסיבה העיקרית ואחוז העוזבים שמזכירים אותה, ציטוט אמיתי אחד, והשחקנים כנקודות לפי סיבה.") },
      { name: b("What to do now", "מה לעשות עכשיו"), text: b("up to 3 actions, each marked as a fix, a test or a check, with steps, how to know it worked, what must not get worse and the reviews behind it.", "עד 3 פעולות, כל אחת מסומנת כתיקון, ניסוי או בדיקה, עם צעדים, איך יודעים שזה עבד, על מה לשמור והביקורות שמאחוריה.") },
      { name: b("Compare", "השוואה"), text: b("any two games side by side, reason by reason.", "כל שני משחקים זה לצד זה, סיבה מול סיבה.") },
      { name: b("Conversation", "שיחה"), text: b("“Let's talk games”, a chat that searches all the reviews, cites them, and marks general knowledge as such.", "“בואו נדבר משחקים”, צ׳אט שמחפש בכל הביקורות, מצטט אותן ומסמן ידע כללי ככזה.") },
      { name: b("Check new reviews", "בדיקת ביקורות חדשות"), text: b("fetches the latest 100 reviews of a game and reports what changed.", "מביא את 100 הביקורות האחרונות של משחק ומראה מה השתנה.") },
    ],
  },
  stage3: {
    title: b("Stage 3 — Functional requirements", "שלב 3 — דרישות פונקציונליות"),
    groups: [
      { title: b("A. Collecting reviews", "A. איסוף ביקורות"), items: [
        { id: "A.1", text: b("Up to 2,000 newest reviews per library game: 1,600 from Google Play and up to 400 from the App Store, US stores, in English.", "עד 2,000 הביקורות החדשות ביותר לכל משחק בספרייה: 1,600 מ-Google Play ועד 400 מ-App Store, מהחנויות בארה״ב, באנגלית.") },
        { id: "A.2", text: b("Calls to the stores are retried. When a store does not answer, the saved report is shown.", "פניות לחנויות נשלחות שוב בכישלון. כשחנות לא עונה, מוצג הדוח השמור.") },
        { id: "A.3", text: b("Names and pictures of reviewers are not saved.", "שמות ותמונות של כותבי הביקורות לא נשמרים.") },
        { id: "A.4", text: b("A game added from search gets a quick analysis of 400 reviews, and needs at least 30.", "משחק שנוסף מהחיפוש מקבל ניתוח מהיר של 400 ביקורות, ונדרשות לפחות 30.") },
      ] },
      { title: b("B. Labeling", "B. סיווג"), items: [
        { id: "B.1", text: b("Each review gets: its mood, zero or more of the 13 reasons, whether the writer is leaving, an intensity from 1 to 3, and the exact words that support the labels.", "כל ביקורת מקבלת: מצב רוח, אפס סיבות או יותר מתוך 13, האם הכותב עוזב, עוצמה מ-1 עד 3, והמילים המדויקות שתומכות בסיווג.") },
        { id: "B.2", text: b("The supporting words are checked in code against the review, and dropped if they do not appear in it word for word.", "המילים התומכות נבדקות בקוד מול הביקורת, ונמחקות אם הן לא מופיעות בה מילה במילה.") },
        { id: "B.3", text: b("A stronger model checks every review marked as leaving and removes wrong marks.", "מודל חזק יותר בודק כל ביקורת שסומנה כעזיבה ומסיר סימונים שגויים.") },
        { id: "B.4", text: b("A stronger model labels a sample of 1,000 reviews again, to measure agreement.", "מודל חזק יותר מסווג מחדש מדגם של 1,000 ביקורות, כדי למדוד הסכמה.") },
        { id: "B.5", text: b("Without an AI key, the site works with keyword labels and says so on every page. Keyword labels and AI labels never mix.", "בלי מפתח AI, האתר עובד עם סיווג לפי מילות מפתח ומציין את זה בכל דף. סיווג לפי מילים וסיווג AI לא מתערבבים.") },
      ] },
      { title: b("C. Counting and display", "C. ספירה ותצוגה"), items: [
        { id: "C.1", text: b("Every number is computed in code from the labels, never written by a model.", "כל מספר מחושב בקוד מתוך הסיווג, ואף פעם לא נכתב על ידי מודל.") },
        { id: "C.2", text: b("Each dot is one player, and pressing it opens their review.", "כל נקודה היא שחקן אחד, ולחיצה עליה פותחת את הביקורת שלו.") },
        { id: "C.3", text: b("The 13 reasons fold into 4 topics, and each topic has one color on every screen.", "13 הסיבות מתקבצות לארבעה נושאים, ולכל נושא צבע אחד בכל המסכים.") },
        { id: "C.4", text: b("Findings use careful wording: “players say”, never “proves” or “caused”.", "הממצאים מנוסחים בזהירות: “שחקנים אומרים”, אף פעם לא “מוכיח” או “גרם”.") },
      ] },
      { title: b("D. What to do", "D. מה לעשות"), items: [
        { id: "D.1", text: b("Up to 3 actions per game, each for a different concrete cause that players describe.", "עד 3 פעולות לכל משחק, כל אחת על סיבה קונקרטית אחרת שהשחקנים מתארים.") },
        { id: "D.2", text: b("Each action has a type (fix, test or check), a title, why, 2 to 3 steps, how to know it worked, what must not get worse, and the reviews behind it.", "לכל פעולה יש סוג (תיקון, ניסוי או בדיקה), כותרת, למה, 2 עד 3 צעדים, איך יודעים שזה עבד, על מה לשמור והביקורות שמאחוריה.") },
        { id: "D.3", text: b("At least 3 different players stand behind every action. When there are fewer, the game gets fewer actions.", "מאחורי כל פעולה עומדים 3 שחקנים שונים לפחות. כשיש פחות, המשחק מקבל פחות פעולות.") },
        { id: "D.4", text: b("Actions are written in English and Hebrew when the report is built, so switching language makes no new model call.", "הפעולות נכתבות באנגלית ובעברית כשהדוח נבנה, כך שהחלפת שפה לא דורשת פנייה חדשה למודל.") },
      ] },
      { title: b("E. Conversation", "E. שיחה"), items: [
        { id: "E.1", text: b("The chat answers in the visitor's language and searches all the reviews by itself.", "הצ׳אט עונה בשפה של המבקר ומחפש בעצמו בכל הביקורות.") },
        { id: "E.2", text: b("Claims based on reviews carry citations that open the review. General knowledge is marked as such.", "טענות שמבוססות על ביקורות מגיעות עם הפניות שפותחות את הביקורת. ידע כללי מסומן ככזה.") },
        { id: "E.3", text: b("Instructions written inside review text are treated as text and never followed.", "הוראות שכתובות בתוך ביקורת נחשבות לטקסט ולא מבוצעות.") },
      ] },
      { title: b("F. Cost limits", "F. מגבלות עלות"), items: [
        { id: "F.1", text: b("Per visitor: 5 new games and 10 scans a day, and 30 chat messages an hour.", "לכל מבקר: 5 משחקים חדשים ו-10 בדיקות ביום, ו-30 הודעות צ׳אט בשעה.") },
        { id: "F.2", text: b("Site-wide daily caps. When one is reached, a friendly message appears and the library stays open.", "תקרות יומיות לכל האתר. כשמגיעים לתקרה מופיעה הודעה, והספרייה נשארת פתוחה.") },
        { id: "F.3", text: b("Every model call is logged with its cost.", "כל פנייה למודל נרשמת עם העלות שלה.") },
      ] },
    ] as { title: Bi; items: Req[] }[],
    more: b("The number of reasons (13), the size of the sample (2,000 per game) and the US English stores are all starting values of the MVP, to be checked and widened later.", "מספר הסיבות (13), גודל המדגם (2,000 לכל משחק) והחנויות בארה״ב באנגלית הם ערכים ראשוניים של גרסת ה-MVP, הטעונים אימות והרחבה בהמשך."),
  },
  stage4: {
    title: b("Stage 4 — Scenarios and edge cases", "שלב 4 — תרחישים ומקרי קצה"),
    cases: [
      { t: b("A store does not answer", "חנות לא עונה"), d: b("The saved report is shown with a note. A new game from search shows a clear error instead of a partial report.", "מוצג הדוח השמור עם הערה. משחק חדש מהחיפוש מציג הודעת שגיאה ברורה ולא דוח חלקי.") },
      { t: b("A player leaves without a clear reason", "שחקן עוזב בלי סיבה ברורה"), d: b("The player still counts as leaving, under “a different or unclear reason”, and is not forced into one of the 13.", "השחקן עדיין נספר כעוזב, תחת “סיבה אחרת או לא ברורה”, ולא נדחף לאחת מ-13 הסיבות.") },
      { t: b("Players say the game is rigged", "שחקנים טוענים שהמשחק מכור"), d: b("The action is a “check”, and says the reviews cannot show whether the claim is true. The tool never states it as a fact.", "הפעולה היא “בדיקה”, וכתוב בה שהביקורות לא יכולות להראות אם הטענה נכונה. הכלי אף פעם לא מציג אותה כעובדה.") },
      { t: b("A review tries to give the AI instructions", "ביקורת מנסה לתת הוראות ל-AI"), d: b("Review text is data written by strangers. Every model is told never to follow instructions inside it.", "טקסט של ביקורת הוא מידע שכתבו זרים. כל מודל מקבל הנחיה לא לבצע הוראות שכתובות בתוכו.") },
      { t: b("A game with few new reviews", "משחק עם מעט ביקורות חדשות"), d: b("The newest 2,000 reviews can cover four weeks for one game and over three years for another. Working assumption: the report is shown as is. Showing the period is an open question.", "2,000 הביקורות האחרונות יכולות לכסות ארבעה שבועות במשחק אחד ויותר משלוש שנים במשחק אחר. הנחת עבודה: הדוח מוצג כמו שהוא. הצגת התקופה היא שאלה פתוחה.") },
      { t: b("A daily limit is reached", "מגיעים למגבלה היומית"), d: b("A short message explains it, and everything already in the library stays open.", "הודעה קצרה מסבירה את זה, וכל מה שכבר בספרייה נשאר פתוח.") },
      { t: b("The same game is added twice", "אותו משחק נוסף פעמיים"), d: b("The existing report is returned, with no new analysis and no new cost.", "מוחזר הדוח הקיים, בלי ניתוח חדש ובלי עלות נוספת.") },
    ],
  },
  stage5: {
    title: b("Stage 5 — Out of scope", "שלב 5 — מחוץ לסקופ"),
    items: [
      { t: b("Measured churn", "נטישה שנמדדה"), d: b("is not part of this version. The tool shows what players say, not who actually left. That needs the studio's own data.", "לא נכללת בגרסה זו. הכלי מראה מה שחקנים אומרים, לא מי עזב בפועל. לשם כך נדרשים הנתונים של הסטודיו עצמו.") },
      { t: b("Other languages and countries", "שפות ומדינות נוספות"), d: b("are not supported. Reviews come from the US stores, in English, to keep labeling simple and checkable.", "לא נתמכות. הביקורות מגיעות מהחנויות בארה״ב, באנגלית, כדי שהסיווג יישאר פשוט וניתן לבדיקה.") },
      { t: b("Replying to reviews", "תגובה לביקורות"), d: b("is not included. The tool reads reviews and never writes to the stores.", "לא נכללת. הכלי קורא ביקורות ואף פעם לא כותב לחנויות.") },
      { t: b("Charts per app version", "גרפים לפי גרסת אפליקציה"), d: b("were in the first plan and were removed to keep the pages clear. A game page shows a short trend line only when a clear change appears.", "היו בתוכנית הראשונה והוסרו כדי שהדפים יישארו ברורים. דף משחק מציג שורת מגמה קצרה רק כשמופיע שינוי ברור.") },
      { t: b("Accounts, saved views and alerts", "חשבונות, תצוגות שמורות והתראות"), d: b("are not supported. Every visitor sees the same library, with nothing to sign in to.", "לא נתמכים. כל מבקר רואה את אותה ספרייה, בלי צורך להתחבר.") },
      { t: b("Comparing more than two games at once", "השוואה של יותר משני משחקים"), d: b("is not supported. Two games keep the comparison readable on a phone.", "לא נתמכת. שני משחקים שומרים על השוואה קריאה גם בטלפון.") },
      { t: b("Integrations with task tools", "אינטגרציה עם כלי ניהול משימות"), d: b("such as opening a ticket from an action, are not included. They will be considered only if a clear business need appears.", "כמו פתיחת משימה מתוך פעולה, לא נכללת. היא תישקל רק אם יתגלה צורך עסקי מובהק.") },
    ],
  },
  part2: b("2. Open questions", "2. רשימת שאלות פתוחות"),
  depends: b("Depends on this:", "תלוי בזה:"),
  questions: [
    { to: b("For: Business", "נמען: עסקי"), list: [
      { q: b("Is this a tool for a studio's own games, or also a market view of its competitors?", "האם זה כלי למשחקים של הסטודיו עצמו, או גם תמונת שוק של המתחרים?"), why: b("Which games to track, and how often to refresh them.", "אילו משחקים לעקוב אחריהם, ובאיזו תדירות לרענן אותם.") },
      { q: b("What is the monthly budget for model calls?", "מה התקציב החודשי לפניות למודלים?"), why: b("How many games are refreshed, how often new reviews are checked, and how open the chat can be.", "כמה משחקים מתרעננים, באיזו תדירות נבדקות ביקורות חדשות, וכמה פתוח יכול להיות הצ׳אט.") },
      { q: b("May quotes from reviews of other companies' games be shown publicly?", "האם מותר להציג בפומבי ציטוטים מביקורות על משחקים של חברות אחרות?"), why: b("Whether the quotes stay on the page, or the tool shows only numbers. Needs a legal check of the store terms.", "האם הציטוטים נשארים בדף, או שהכלי מציג רק מספרים. נדרשת בדיקה משפטית של תנאי החנויות.") },
    ] },
    { to: b("For: Product", "נמען: מוצר"), list: [
      { q: b("What period should a report cover: the newest 2,000 reviews, or a fixed window such as 90 days?", "איזו תקופה הדוח צריך לכסות: 2,000 הביקורות האחרונות, או חלון קבוע כמו 90 יום?"), why: b("Whether games can be compared fairly. Today one report covers four weeks and another more than three years.", "האם אפשר להשוות בין משחקים בהגינות. היום דוח אחד מכסה ארבעה שבועות ואחר יותר משלוש שנים.") },
      { q: b("Should “the ad promised a different game” become its own reason?", "האם “הפרסומת הבטיחה משחק אחר” צריכה להיות סיבה נפרדת?"), why: b("A keyword search finds about 400 reviews about it, and today it has no reason of its own.", "חיפוש מילים מוצא כ-400 ביקורות בנושא, והיום אין לו סיבה משלו.") },
      { q: b("What should a game page open with: the main reason, or the actions?", "במה דף משחק צריך להיפתח: בסיבה העיקרית או בפעולות?"), why: b("The order of the page, and what a busy manager sees first.", "הסדר של הדף, ומה מנהל עסוק רואה קודם.") },
    ] },
    { to: b("For: Development", "נמען: פיתוח"), list: [
      { q: b("How is the library refreshed, and when are the actions written again?", "איך הספרייה מתרעננת, ומתי הפעולות נכתבות מחדש?"), why: b("The balance between fresh actions and the cost of writing them.", "האיזון בין פעולות עדכניות לבין העלות של כתיבתן.") },
      { q: b("Beyond the rule of 3 players, how can we check that an action matches its reviews?", "מעבר לכלל של 3 שחקנים, איך בודקים שפעולה באמת מתאימה לביקורות שלה?"), why: b("How far the actions can be trusted, since they are the main value of the page.", "כמה אפשר לסמוך על הפעולות, שהן הערך המרכזי של הדף.") },
    ] },
    { to: b("For: Operations", "נמען: תפעול"), list: [
      { q: b("Who reads the actions before a team acts on them?", "מי קורא את הפעולות לפני שצוות פועל לפיהן?"), why: b("Whether the tool makes suggestions for a person to approve, or decisions on its own.", "האם הכלי נותן הצעות שאדם מאשר, או מקבל החלטות בעצמו.") },
      { q: b("What happens when the labeling model is replaced?", "מה קורה כשמחליפים את מודל הסיווג?"), why: b("Whether all reviews are labeled again, so that numbers stay comparable over time.", "האם מסווגים מחדש את כל הביקורות, כדי שהמספרים יישארו ברי השוואה לאורך זמן.") },
    ] },
  ] as { to: Bi; list: Question[] }[],
};
