# Pay or Quit

Reads public player reviews of mobile games and shows where monetization pressure makes players say they are quitting. English and Hebrew.

Live site: https://pay-or-quit.vercel.app

| Page | What is there |
|---|---|
| [`/`](https://pay-or-quit.vercel.app) | Landing page, with links to everything below |
| [`/problem`](https://pay-or-quit.vercel.app/problem) | The problem |
| [`/video`](https://pay-or-quit.vercel.app/video) | Explainer video |
| [`/demo`](https://pay-or-quit.vercel.app/demo) | The live demo |
| [`/prd`](https://pay-or-quit.vercel.app/prd) | PRD |
| [`/about`](https://pay-or-quit.vercel.app/about) | About me |

## Run it

```bash
npm install
cp .env.example .env.local   # add ANTHROPIC_API_KEY (optional, see below)
npm run dev
```

Without an Anthropic key the app works on real reviews with simple keyword labels, and says so in the footer of every page. Chat and translation are off.

## Library data

| Command | What it does | Cost |
|---|---|---|
| `npm run seed -- fetch` | Downloads up to 2,000 recent reviews per game | Free |
| `npm run seed -- preview` | Builds keyword-label reports | Free |
| `npm run seed -- estimate` | Estimates the AI run | Free |
| `npm run seed -- ai --yes` | AI labels (Batch API) | Paid |
| `npm run seed -- judge --yes` | Optional: a stronger model checks a sample of 1,000 labels | Paid |
| `npm run seed -- leaving --yes` | A stronger model checks every review marked as leaving and removes wrong marks | Paid, about $0.70 for the full library |
| `npm run seed -- plan --yes` | What to do for each game, with the reviews behind it | Paid |

Add `--games=wordscapes,royal-match` to limit any command. A repeated `ai` run skips reviews that already have AI labels, and continues a batch that was interrupted.

## Storage

JSON files in `data/` by default. Set `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` to use Supabase, after running `supabase/schema.sql` once. With Supabase on, run `fetch` and the report commands again to fill it.

On Vercel without Supabase nothing can be saved. A newly analyzed game is sent to the visitor's browser and lasts as long as that tab. Refreshing a library game is hidden. Chat and translation appear once `ANTHROPIC_API_KEY` is set there. Each server then counts the usage limits for itself, so set a spend limit on the API workspace too.

## Where things are

- `src/lib/aggregate.ts`: every number (shares, timeline, status). Tested in `tests/`.
- `src/lib/ai/`: labels, action plans, chat.
- `src/lib/pipeline.ts`: scan and new-game analysis.
- `src/lib/limits.ts`: daily and hourly limits.
- `src/i18n/`: all interface text. A test checks that both languages have the same keys.
