import type { Game } from "./types";
type Seed = Pick<Game, "id" | "group" | "tags"> & { playId: string; appStoreId: string };
const s = (id: string, group: "zynga" | "competitor", tag: string, playId: string, appStoreId: string): Seed => ({ id, group, tags: [tag], playId, appStoreId });

/** Store IDs checked against Google Play search and the iTunes Search API on 2026-12-16. */
export const SEED_GAMES: Seed[] = [
  s("words-with-friends", "zynga", "word", "com.zynga.words3", "1196764367"),
  s("farmville-3", "zynga", "farming", "com.zynga.farmville3", "843506607"),
  s("csr-racing-2", "zynga", "racing", "com.naturalmotion.customstreetracer2", "887947640"),
  s("merge-dragons", "zynga", "puzzle", "com.gramgames.mergedragons", "1208952944"),
  s("toon-blast", "zynga", "puzzle", "net.peakgames.toonblast", "1176027022"),
  s("toy-blast", "zynga", "puzzle", "net.peakgames.amy", "890378044"),
  s("match-factory", "zynga", "puzzle", "net.peakgames.match", "6449094229"),
  s("empires-puzzles", "zynga", "puzzle", "com.smallgiantgames.empires", "1117841866"),
  s("zynga-poker", "zynga", "casino", "com.zynga.livepoker", "354902315"),
  s("harry-potter-puzzles", "zynga", "puzzle", "com.zynga.pottermatch", "1434505322"),
  s("top-eleven", "zynga", "sports", "eu.nordeus.topeleven.android", "459035295"),
  s("royal-match", "competitor", "puzzle", "com.dreamgames.royalmatch", "1482155847"),
  s("candy-crush-saga", "competitor", "puzzle", "com.king.candycrushsaga", "553834731"),
  s("monopoly-go", "competitor", "casino", "com.scopely.monopolygo", "1621328561"),
  s("coin-master", "competitor", "casino", "com.moonactive.coinmaster", "406889139"),
  s("township", "competitor", "farming", "com.playrix.township", "638689075"),
  s("hay-day", "competitor", "farming", "com.supercell.hayday", "506627515"),
  s("scrabble-go", "competitor", "word", "com.pieyel.scrabble", "1215933788"),
  s("wordscapes", "competitor", "word", "com.peoplefun.wordcross", "1207472156"),
  s("gardenscapes", "competitor", "puzzle", "com.playrix.gardenscapes", "1105855019"),
  s("homescapes", "competitor", "puzzle", "com.playrix.homescapes", "1195621598"),
  s("merge-mansion", "competitor", "puzzle", "com.everywear.game5", "1484442152"),
  s("asphalt-legends", "competitor", "racing", "com.gameloft.android.ANMP.GloftA9HM", "805603214"),
  s("wsop-poker", "competitor", "casino", "com.playtika.wsop.gp", "719525810"),
  s("governor-of-poker", "competitor", "casino", "com.youdagames.gop3multiplayer", "877638937"),
];
