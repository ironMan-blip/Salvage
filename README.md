# Salvage

**From farm loss to full plates.**

Salvage is a Bangla app and SMS service. It sells surplus and near-expiry food to the nearest buyer who can use it, before the food spoils. It also records every kilo of food saved.

| | |
|---|---|
| Event | Aethermind Hackathon 2026, Round 1 |
| Track | Daily Goods (FMCG) & Retail |
| Goal | UN SDG 12.3: cut food loss and waste |
| Team | 404_hunger (Team ID AM26-0365) |
| Institution | BRAC University |
| Stage | Clickable frontend prototype. No backend, real data or partners yet |

## What is in this folder

| File | What it is |
|---|---|
| `salvage-deck.html` | The pitch deck (7 slides, in Lean Canvas order). Open it in a web browser. |
| `Salvage_404_hunger_AM26-0365.pdf` | The same deck as a PDF, for submission. |
| `slide-plan.md` | The working plan: all data and sources, feature details, edge cases, security risks and open questions. |
| `README.md` | This file. |
| `docs/` | The clickable frontend prototype, served by GitHub Pages. No backend: data lives in the browser's localStorage. `logic.js` holds pricing, SMS parsing and matching; `app.js` + `i18n.js` run the phone app; `site.css` and `app.css` are built CSS. `assets/` holds WebP photos. |
| `styles/` | Tailwind CSS + daisyUI sources for `docs/site.css` and `docs/app.css`. After changing classes, run `npm install` once, then `npm run build`, and commit the built CSS. |
| `tests/logic.test.mjs` | Self-check for the pricing ladder, SMS parser and matching. Run `npm test`. |

## Live prototype

- Landing page: https://ironman-blip.github.io/Salvage/
- App: https://ironman-blip.github.io/Salvage/app.html

Pick a role (farmer, superstore, processor, restaurant, food bank), list food by form or simulated SMS, use the demo clock to move time forward, accept as a buyer, confirm the handover code and see the impact page. English and Bangla. SMS, voice, payments and buyers are simulated.

Run locally:

```sh
npm install        # once
npm run build      # rebuild docs/site.css and docs/app.css after class changes
npm test           # pricing, SMS parser and matching self-check
python3 -m http.server -d docs   # then open http://localhost:8000
```

## The problem

Bangladesh loses a lot of food while many people go hungry:

- **34%** of the country's food is lost or wasted. That is worth **4% of GDP**. (World Bank / FAO / CPD, Sep 2025)
- **40.2%** of fruits and vegetables are lost each year. Total food lost: **21.1 million tonnes**. (BARC, Oct 2024)
- Each person wastes **82 kg** of food a year at home. (UNEP Food Waste Index 2024)
- About **16 million** people faced high food insecurity in 2025. (Global Report on Food Crises 2026)

**The core problem:** surplus food has no fast way to reach a buyer before it spoils. Farmers throw away extra crops. Shops throw away food near its expiry date. Processors, restaurants and food banks who would take this food do not hear about it in time.

## The solution

Salvage gets surplus food to a buyer **in hours, not days**. It works in 4 steps:

1. **List:** farmers list food by app, SMS or voice, in Bangla. Shops upload near-expiry stock.
   Example SMS: `TOMATO 300KG B`
2. **Price:** the price goes down as the food gets closer to spoiling, so it sells in time.
   Example: "40 yogurt cups, 2 days left: mark down 30% now."
3. **Match:** the nearest suitable buyer gets an alert, based on food grade, distance and time left.
4. **Pick up and pay:** one shared van collects from several sellers. The seller is paid by bKash or Nagad after the buyer accepts the food.

### The rescue ladder

Food moves down the ladder only when time runs out:

**Full price → Markdown → Processors (sauce, pickle, drying) → Restaurants → Food banks → Animal feed / compost**

### Two example stories

- **A farmer in Bogura** has 300 kg of unsold tomatoes. They send one SMS. Salvage matches them with a sauce maker. A shared van picks up the tomatoes the next morning. The farmer is paid by bKash.
- **A superstore in Dhaka** has yogurt that expires in 2 days. Salvage marks it down 30%. What is still unsold at 12 hours goes to restaurants. At 4 hours left, a food bank picks it up.

### Why it works in Bangladesh now

- **98.9%** of households own a mobile phone, and **73.4%** own a smartphone. (BBS, 2026)
- There are **146 million** mobile money accounts, **77 million** of them rural. (Bangladesh Bank, Aug 2025)

So SMS listing and mobile payment can reach almost everyone, even people with basic phones.

### Trust built in

- Buyers and NGOs are checked before they can join.
- A handover code is used at pickup.
- Payment is released only after the buyer accepts the food.
- Food past its "use by" date is never sold or donated.

## Class diagram

A simple plan of the main parts of Salvage and how they connect. (GitHub draws it from the Mermaid code.)

```mermaid
classDiagram
    class User {
        phone
        name
        area
        verified
        rating
    }
    class Seller {
        type: farmer | wholesaler | superstore | distributor
        listFood()
    }
    class Buyer {
        type: processor | restaurant | discount shop
        acceptAlert()
        acceptFood()
        rejectFood()
    }
    class Receiver {
        type: food bank | NGO
        ngoChecked
    }
    class Listing {
        food
        kilos
        grade
        useByDate
        channel: app | SMS | voice
        photo
        status
    }
    class Pricing {
        fullPrice
        currentPrice
        ladderStep: full | markdown | processor | restaurant | food bank | feed/compost
        markDown()
        moveDownLadder()
    }
    class Match {
        distance
        hoursLeft
        findNearestBuyer()
        sendAlert()
    }
    class Pickup {
        sharedVan
        cooledRoute
        route
        planRoute()
    }
    class Handover {
        code
        photo
        confirmedByBoth
    }
    class Payment {
        method: bKash | Nagad
        amount
        fee
        confirmedByService
        release()
    }
    class ImpactRecord {
        kilosSaved
        co2Saved
        soldBeforeExpiry
        hoursToPickup
        esgReport()
    }

    User <|-- Seller
    User <|-- Buyer
    User <|-- Receiver
    Seller "1" --> "*" Listing : lists
    Listing "1" --> "1" Pricing : price falls with time
    Listing "1" --> "0..1" Match : matched by
    Match --> Buyer : alerts
    Match --> Receiver : alerts (donation)
    Pickup "1" --> "*" Listing : collects from many sellers
    Pickup "1" --> "*" Handover : at each stop
    Handover --> Payment : buyer accepts, then pay
    Payment --> Seller : pays
    Handover --> ImpactRecord : records kilos saved
```

## What already exists, and what is new

| Who | What they do | What is missing |
|---|---|---|
| iFarmer, Fashol, AgroShift | Move fresh produce from farms to shops and buyers | Built for normal fresh supply. No pricing by time left, no route for surplus. |
| Foodi Food Rescue | Resells cancelled restaurant orders at a discount | Cooked meals for consumers only. Nothing for farms, shops or packaged goods. |
| Superstores (e.g. Shwapno) | Handle near-expiry stock inside each store | No shared channel to processors, restaurants or food banks. |

**What makes Salvage new:**

1. Farm surplus and shop stock on one platform
2. A price that falls with shelf life
3. A rescue ladder from sale to donation
4. Shared pickups across sellers
5. Bangla SMS and voice for basic phones
6. Measured kilos saved, for SDG 12.3

## Business model

**Who uses it**

- **Sellers:** farmers, wholesalers, superstores, FMCG distributors
- **Buyers:** processors, restaurants, discount shops
- **Receivers:** food banks and NGOs
- **First users:** superstores and vegetable growers near Dhaka

**How it makes money**

- A fee on each sale
- A monthly plan for shops
- A pickup (logistics) fee
- Impact (ESG) reports sold to FMCG brands

**Costs**

- **MVP: Tk 0.** Built only with free and open-source tools.
- **Pilot:** real SMS, payment fees, pickup vans and field agents.

**What we measure:** kilos of food rescued, % sold before expiry, hours from listing to pickup, and how many sellers and buyers come back.

**Market size:** the FMCG and retail market in Bangladesh is over **Tk 80,000 crore** and grows 10–12% a year. About **$2.4 billion** is lost each year from wasted fruits and vegetables.

## How we will build it (MVP, Tk 0)

| Need | Free tool |
|---|---|
| Web app for sellers, buyers and dashboard | Next.js + Tailwind |
| Hosting | Vercel Hobby or Cloudflare Pages |
| Database, login, location search | Supabase free plan (Postgres + Auth + PostGIS) |
| Maps | Leaflet + OpenStreetMap |
| Shared pickup routes | Google OR-Tools, or openrouteservice |
| Shelf-life pricing | Rules first (price falls with time left), then a simple scikit-learn model |
| Bangla voice listing | Browser Web Speech API (bn-BD) |
| SMS listing | Simulated SMS inbox (real SMS costs money, so it waits for the pilot) |
| bKash / Nagad payment | Simulated payment screen (real one waits for the pilot) |
| CO₂ saved | A table of published emission factors |

## Roadmap

| When | Step | What happens |
|---|---|---|
| Now (hackathon) | Build the MVP | Web app, simulated SMS listing, shelf-life pricing, matching and an impact dashboard, all on free tools. |
| Months 1–4 | Pilot | One district near Dhaka with a superstore, processors, a food bank and local farmers. Real SMS and bKash. |
| Months 5–12 | Scale | More districts, shared cold-box routes, shop subscriptions and impact reports for FMCG brands. |

## Main risks and how we handle them

- **Unsafe food:** nothing is sold after its "use by" date. Meat, fish and dairy go only on cooled routes, or are not accepted in the MVP.
- **No buyers at the start:** start in one district with processors that buy every day, then add shops.
- **Food arrives spoiled:** photo at pickup, the buyer can reject it, and payment waits until the buyer accepts.
- **Fake accounts or fake NGOs:** phone sign-up checks, NGO checks, ratings and limits.
- **Fake "kilos saved" numbers:** both sides confirm each handover with a code and a photo. Random checks.
- **Privacy:** buyers see only the farmer's area, not their exact location, until a deal is made. Photo location data is removed.
- **Payment fraud:** a payment counts only when the payment service confirms it, never from a screenshot.

See `slide-plan.md` for the full list of edge cases and security fixes.

## Still to decide

1. Pilot goals (100 tonnes, 500+ farmers, 20 shops, under 24 hours): keep or change?
2. Fee per sale (8–12%): keep or change?
3. Research more Bangladeshi competitors before the final deck.

## Team 404_hunger, BRAC University

| Name | Role |
|---|---|
| Mashrafi Mahmud Rafi | Team Leader, CSE |
| Suhala Nagari | CS |
| Himadri Shikhor Mondal | CS |
| Rida Nawar | CSE |

## Sources

Every number comes from a source dated December 2023 or later. The full list with links is on the last slide of the deck and in `slide-plan.md`.

1. World Bank, FAO & CPD: Bangladesh Food Loss and Waste Diagnostic (Financial Express, 30 Sep 2025)
2. BARC: World Food Day 2024 seminar (BSS, 16 Oct 2024)
3. UNEP: Food Waste Index Report 2024 (TBS, 27 Mar 2024)
4. Global Report on Food Crises 2026 (Daily Star, 25 Apr 2026)
5. Bangladesh Bureau of Statistics: ICT use survey 2026 (Dhaka Tribune, 25 Jul 2026)
6. Bangladesh Bank: mobile money data, Aug 2025 (Financial Express, 19 Oct 2025)
7. Future Startup: Bangladesh agritech startups (23 Oct 2024)
8. Foodi Food Rescue (Bangladesh Monitor, 24 May 2025; TBS, 12 Mar 2026)
9. Industry estimates: FMCG and retail market (TBS, 14 May 2026)
10. LixCap: Cold Chain Investment Conference 2024 (TBS, 28 Feb 2024)
11. FAO: Food Loss and Waste Day 2025 (FAO Newsroom, 29 Sep 2025)
