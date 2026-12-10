# Style Yourself

Clean cuts. Consistent quality. Every time.

Style Yourself is a salon web app. Customers upload a photo, preview a hairstyle on themselves with their own hair texture, look at the result from four angles, book a stylist, leave reviews, and buy hair care products. Salon staff manage everything from an admin dashboard.

```
style-yourself/
├── client/   React 18, Vite, Tailwind CSS, React Router   -> deploy to Vercel
├── server/   Node.js 22, Express 5, MongoDB (Mongoose)     -> deploy to Render
├── render.yaml            Render blueprint for the API
├── docker-compose.yml     Local MongoDB and Redis
└── .github/workflows/     CI: server tests and client build
```

## Features

| Feature | What it does |
| --- | --- |
| Hairstyle catalog | Kids, Adults, Men and Women categories, with filters for hair texture and a search box. |
| AI try-on | Edits the customer's photo so only the hair changes. Uses Replicate first and falls back to Stability AI if Replicate fails or is not configured. |
| Complete the look | After a preview, customers can add glasses (round, rectangle, browline, cat-eye, rimless), shades (aviators, wayfarers, round, oversized, sport wrap) and an outfit (casual to formal, with a separate set for Kids styles). |
| 360° view | Generates left, back and right views from the front preview and shows them in a viewer you can drag, swipe, or play. |
| TextureFit | Each account stores a hair texture (Straight, Wavy, Curly, Coily). It is added to every AI prompt and used for recommendations. |
| Two-minute limit | Every AI job runs in the background and is stopped at 120 seconds (configurable). The page shows a live timer and progress bar. |
| Result caching | The same photo, style and texture returns the earlier result instead of paying for a new one. |
| Discover (swipe) | Customers swipe through styles one card at a time: right to like, left to pass, up to save. Buttons and arrow keys work too, and the last swipe can be undone. |
| Taste matching | Every like, pass, save and finished preview teaches the app what the customer leans toward (category, texture, face shape, upkeep, price and stylist). Each card shows a match percentage and short reasons. |
| Recommendations | The "For you" page ranks styles by hair texture, face shape, ratings and what the customer has liked. Passed styles are left out. |
| Today's look | A daily pick on the "For you" page: one easy-upkeep style from the customer's top matches, plus eyewear and an outfit based on what they have tried before. It stays the same all day and changes the next day. |
| Barbershop reference cuts | 22 men's cuts (fades, tapers, waves, crops, quiffs, pompadours and more) taken from the salon's two haircut charts. `npm run seed` adds any that are missing. |
| Booking | Shows each stylist's open time slots. The database refuses two active bookings for the same stylist, date and time. |
| Ratings and reviews | One review per customer per hairstyle or stylist. Averages update automatically. |
| Stylist profiles | Bio, specialties, working hours, styles they offer, and reviews. |
| Shop | Cart, Stripe Checkout, stock tracking, and order history. Prices always come from the database. |
| Gallery | Customers can share a preview. Posts stay hidden until an admin approves them. |
| Admin dashboard | Stats, appointment status, catalog editing with photo upload, gallery moderation, and orders. |

### How the AI parts actually work

- **Front preview.** The default model is `black-forest-labs/flux-kontext-pro` on Replicate, an image-editing model that takes a photo and an instruction. The prompt asks it to change only the hairstyle and keep the face, skin tone, natural hair color, lighting and background. You can switch to any Replicate model that accepts `prompt` and `input_image` by changing `REPLICATE_MODEL`.
- **Fallback.** If Replicate fails, the server calls Stability AI's search-and-replace endpoint, which finds the hair in the photo and replaces it.
- **Glasses, shades and outfits.** A second edit on the front preview adds the chosen eyewear and/or clothing while keeping the face and hair the same. This needs Replicate. The options and the exact wording sent to the AI live in `server/src/services/ai/looks.js`, so you can add or rename items there. Outfits come out best on photos that include the shoulders; on a tight face crop the model has little clothing to change.
- **360° view.** These are three extra AI images (left, back, right) generated in parallel from the front preview, or from the look if glasses or an outfit were added. They are not a 3D model, so details can differ slightly between angles, and the app tells customers this. This feature needs Replicate, because Stability's endpoint cannot change the camera angle.
- **Recommendations and taste matching** are weighted counting, not machine learning. Likes count 1, saves 1.5, finished previews 0.5 and passes -0.7, spread over each style's features. The code is in `server/src/services/taste.js`. New accounts start from their hair profile and ratings, so matches get better after about ten swipes.
- **Reference cuts** are stored as names, descriptions and AI prompts in `server/src/scripts/referenceCuts.js`. The chart photos are not used on the site. They are added with a price of 0, so set real prices in Admin > Hairstyles and upload your own photos of each cut before customers book them.
- **The two-minute limit is a hard stop, not a promise of speed.** How long a preview takes depends on the provider's load. The admin dashboard shows the real average time once previews start running.

## Run it on your computer

You need Node.js 22 and Docker (for MongoDB and Redis). You can also use a free MongoDB Atlas database instead of Docker.

```bash
docker compose up -d
```

```bash
cd server
cp .env.example .env
npm install
npm run seed
npm run dev
```

In `server/.env`, set `AI_DEMO_MODE=true` if you have no AI keys yet. Demo mode returns your original photo so you can click through the whole flow without paying for AI calls. `npm run seed` creates the admin account from `ADMIN_EMAIL` and `ADMIN_PASSWORD`, plus starter stylists, hairstyles and products.

In a second terminal:

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

Open http://localhost:5173 and log in with the admin email and password from `server/.env`.

### Tests

```bash
cd server
npm test
```

The tests need MongoDB running (the Docker command above is enough). They cover sign-up and login, admin permissions, the catalog, recommendations, swiping and taste matching, today's look, reviews, double-booking protection, AI jobs and caching, glasses and outfit looks, upload checks, Stripe webhook signatures, and stock limits.

## Deploy to production

You will create accounts on these services. All of them have free or test tiers you can start with.

| Service | Used for | Where to get the value |
| --- | --- | --- |
| MongoDB Atlas | Database | Atlas > Database > Connect > Drivers |
| Render | API server | render.com |
| Vercel | Website | vercel.com |
| Replicate | AI previews and 360° views | replicate.com/account/api-tokens |
| Stability AI | Backup AI previews (optional) | platform.stability.ai/account/keys |
| Stripe | Shop payments | dashboard.stripe.com > Developers > API keys |
| Redis (optional) | Background job queue | Render Key Value, Upstash, or Redis Cloud |

### 1. Put the code on GitHub

Create an empty repository on GitHub, then from the `style-yourself` folder:

```bash
git init
git add .
git commit -m "Style Yourself"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/style-yourself.git
git push -u origin main
```

The `.gitignore` file keeps your `.env` files out of GitHub.

### 2. Create the database

1. In MongoDB Atlas, create a free cluster.
2. Under Database Access, add a user with a strong password.
3. Under Network Access, allow `0.0.0.0/0`. Render's free plan does not have a fixed IP address, so this is needed. The database password protects it.
4. Copy the connection string, put your password in it, and add `/styleyourself` before the `?`. Example: `mongodb+srv://user:PASSWORD@cluster0.xxxx.mongodb.net/styleyourself?retryWrites=true&w=majority`

### 3. Deploy the API on Render

1. In Render, choose New > Blueprint and select your repository. Render reads `render.yaml`.
2. Fill in the values it asks for:
   - `MONGO_URI`: the Atlas connection string.
   - `CORS_ORIGIN` and `CLIENT_URL`: your Vercel address, such as `https://style-yourself.vercel.app`. You can enter a placeholder now and correct it after step 4.
   - `ADMIN_EMAIL` and `ADMIN_PASSWORD`: the first admin account. It is created automatically the first time the server starts.
   - `REPLICATE_API_TOKEN` and, optionally, `STABILITY_API_KEY`.
   - `STRIPE_SECRET_KEY`: start with your `sk_test_...` key.
   - `STRIPE_WEBHOOK_SECRET`: leave it empty for now and fill it in during step 5.
   - `REDIS_URL`: leave it empty to run AI jobs inside the web server, or paste a Redis URL.
3. Render creates `JWT_SECRET` for you.
4. After the deploy, open `https://YOUR-API.onrender.com/api/health`. It should show `{"status":"ok","database":"connected"}`.

To add the starter stylists, hairstyles and products, run the seed once from your computer against the production database:

```bash
cd server
MONGO_URI="your-atlas-connection-string" npm run seed
```

Or add everything yourself in the admin dashboard.

Render's free plan puts the server to sleep after about 15 minutes without traffic, and the first request after that is slow. Use a paid instance for a real salon.

### 4. Deploy the website on Vercel

1. In Vercel, choose Add New > Project and import the repository.
2. Set Root Directory to `client`. Vercel detects Vite.
3. Add the environment variable `VITE_API_URL` with your Render URL, such as `https://style-yourself-api.onrender.com`, with no trailing slash.
4. Deploy. `client/vercel.json` makes page refreshes work on every route.
5. Go back to Render and set `CORS_ORIGIN` and `CLIENT_URL` to the exact Vercel URL, then redeploy the API.

If you use a custom domain, put it in `CORS_ORIGIN` and `CLIENT_URL`. `CORS_ORIGIN` accepts more than one address separated by commas.

### 5. Connect Stripe

1. In Stripe, go to Developers > Webhooks > Add endpoint.
2. Endpoint URL: `https://YOUR-API.onrender.com/api/stripe/webhook`
3. Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`
4. Copy the signing secret (`whsec_...`) into `STRIPE_WEBHOOK_SECRET` on Render.
5. Test a purchase with card `4242 4242 4242 4242`, any future date, and any CVC.
6. When you are ready to take real money, switch to your live `sk_live_...` key and create a second webhook in live mode with its own signing secret.

The success page also checks the payment directly with Stripe, so orders still show as paid if the webhook arrives late.

### 6. Check the live site

- Register a customer account and pick a hair texture.
- Open a style, upload a photo, and run a preview, then the 360° view.
- Book an appointment, then confirm it in Admin > Appointments.
- Buy a product with the Stripe test card.
- Share a preview, then approve it in Admin > Gallery.

## Environment variables

### Server (`server/.env`)

| Name | Required | Notes |
| --- | --- | --- |
| `MONGO_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | At least 32 characters in production |
| `CORS_ORIGIN` | yes | Website address(es), comma separated |
| `CLIENT_URL` | yes | Website address, used for Stripe redirects |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | first run | Creates the first admin |
| `REPLICATE_API_TOKEN` | for AI | Front previews and 360° views |
| `REPLICATE_MODEL` | no | Default `black-forest-labs/flux-kontext-pro` |
| `STABILITY_API_KEY` | no | Backup for front previews |
| `AI_DEMO_MODE` | no | `true` returns the original photo when no AI key is set. Local testing only. |
| `AI_JOB_TIMEOUT_MS` | no | Default `120000` (two minutes) |
| `STRIPE_SECRET_KEY` | for shop | `sk_test_...` or `sk_live_...` |
| `STRIPE_WEBHOOK_SECRET` | for shop | `whsec_...` from the webhook endpoint |
| `CURRENCY` | no | Default `usd` |
| `REDIS_URL` | no | Turns on the BullMQ queue |
| `RUN_WORKER` | no | `true` runs the queue worker inside the web server |

### Client (`client/.env`)

| Name | Notes |
| --- | --- |
| `VITE_API_URL` | API address with no trailing slash |

## Security and privacy

- Passwords are hashed with bcrypt. Login uses JSON Web Tokens that last 7 days.
- Admin routes check the user's role on the server.
- Login, sign-up and AI requests are rate limited.
- Uploads must be real JPEG, PNG or WebP files, and the server checks the file content as well as the type.
- Customer photos are never served back by the API, and MongoDB deletes them automatically after 24 hours. Generated previews are kept on the customer's account.
- Stripe card details never reach this server. Webhooks are verified with Stripe's signature.
- The privacy page at `/privacy` describes this handling. Review it with someone who knows the privacy rules where your salon operates before you launch.

## API reference

All routes start with `/api`. "User" means a logged-in customer; "admin" means an admin account.

| Method and path | Access | Purpose |
| --- | --- | --- |
| `POST /auth/register`, `POST /auth/login` | public | Create an account or log in |
| `GET /auth/me`, `PATCH /auth/me` | user | Read or update name, hair texture and face shape |
| `POST /auth/me/favorites/:hairstyleId` | user | Save or unsave a style |
| `GET /hairstyles`, `GET /hairstyles/:id` | public | Catalog |
| `POST /hairstyles`, `PUT /hairstyles/:id`, `DELETE /hairstyles/:id` | admin | Manage catalog (delete hides the style) |
| `GET /stylists`, `GET /stylists/:id`, `GET /stylists/:id/availability?date=` | public | Stylists and open slots |
| `POST /appointments`, `GET /appointments/mine`, `PATCH /appointments/:id/cancel` | user | Booking |
| `GET /appointments`, `PATCH /appointments/:id/status` | admin | Manage bookings |
| `GET /reviews?hairstyle=` or `?stylist=`, `POST /reviews`, `DELETE /reviews/:id` | public, user | Reviews |
| `GET /ai/status`, `GET /ai/looks` | public | AI availability, and the glasses/shades/outfit options |
| `POST /ai/jobs`, `GET /ai/jobs/:id`, `GET /ai/jobs` | user | Start and poll jobs. `type` is `preview`, `look` (send `eyewear` and/or `outfit`) or `angles` |
| `GET /recommendations` | user | Ranked styles with match percentage and reasons |
| `GET /discover/deck?limit=` | user | Next cards to swipe |
| `POST /discover/swipe`, `DELETE /discover/swipe/:hairstyleId` | user | Like, pass or save (`action`), or undo a swipe |
| `GET /discover/likes`, `POST /discover/reset` | user | Liked styles, or clear all swipes |
| `GET /discover/today?date=YYYY-MM-DD` | user | Today's look |
| `GET /products`, `POST /checkout`, `GET /checkout/session/:id`, `GET /checkout/orders/mine` | public, user | Shop |
| `POST /stripe/webhook` | Stripe | Payment events |
| `GET /gallery`, `GET /gallery/:id`, `POST /gallery`, `GET /gallery/mine` | public, user | Gallery |
| `GET /gallery/moderation`, `PATCH /gallery/:id/status` | admin | Moderation |
| `POST /images` | admin | Upload a catalog photo |
| `GET /admin/stats` | admin | Dashboard numbers |
| `GET /health` | public | Uptime check |

## What was tested and what was not

Tested in a development container:

- 17 server integration tests pass against MongoDB 7.
- A browser test with Playwright covered sign-up, swiping (drag, keys, save, undo), recommendations, today's look, a demo-mode preview, adding shades and an outfit, a 360° view of that look, a review, a booking, the cart, the admin dashboard with a photo upload, and the mobile menu.
- The BullMQ queue was run against a real Redis server.
- The Replicate and Stability code was run against simulated responses that follow each provider's documented format, including the fallback path.
- Stripe webhook signature checks were tested with Stripe's own test signature helper.
- `npm audit` reports no known vulnerabilities in either package.

Not tested, because no real keys were available:

- Live calls to Replicate, Stability AI and Stripe. Run the checklist in step 6 after you add your keys.
- How good the AI previews look and how long they take on real photos.
- Building the server Docker image. The Dockerfile is optional; Render uses `render.yaml` and runs Node directly.

Images (catalog photos and generated previews) are stored in MongoDB, so the app needs no separate file storage. The free Atlas tier has 512 MB of storage. A busy salon will fill that, so plan to move to a paid Atlas tier or to object storage such as S3 later.

AI providers charge per image. A look with glasses or an outfit is one extra image generation, and a 360° view is three more. Check the current prices on each provider's pricing page before launch.
