# Easy Rent: market position, strengths, weaknesses and how to grow (2026-11-28)

**Bottom line:** Easy Rent's product is ahead of the Sri Lankan rental market. Its stock of listings is far behind. The next
month's work is marketing and partnerships to bring in listings, especially from brokers, not new features.

Method: desk research plus live checks of the competitors' search pages and our own production data on 2026-11-28.
Earlier research this builds on: `_bmad-output/planning-artifacts/broker-pivot/RESEARCH.md` and
`MONETIZATION_REVIEW_2026-08.md`.

---

## 1. The market

| | ikman.lk | LankaPropertyWeb / house.lk | Facebook groups | **Easy Rent** |
|---|---|---|---|---|
| What it is | General classifieds; property is one category | Property-only portal. Same owner runs house.lk (ex-Lamudi) | Informal, free | **Rentals only: short or long-term** |
| Rental search filters | Rent, house size, beds, baths | Rich: near school or hospital, radius, AC, hot water, furnished, "below average price", 360° photos | None | **Power backup, water source, fiber + provider, max deposit, notice period** |
| Power / water / fiber filters | No | No. Only mentioned in some ad text | No | **Yes** |
| Verification | Paid "MEMBER" badges | Paid agent verification (20-point check, launched 2018) | None | **Every number verified on WhatsApp; every listing reviewed before it goes live** |
| How you post | Web form; listing fee above about LKR 10,000/month rent | Web form; free 90-day ads plus paid packages | Post it yourself | **WhatsApp photos and the address; we list it (Sinhala, Tamil, English)** |
| Size | About 3,200 houses for rent in Colombo alone | About 8,600 rentals | Huge but messy | **4 active listings** |

Observed on ikman: most Colombo rental results are broker "MEMBER" ads with file codes, so brokers already drive supply there.

---

## 2. Strengths

1. **Search built for Sri Lanka.** You can filter by power backup, water source, fiber, deposit months and notice period.
   No major competitor offers these filters. Power is still a live concern in 2026, with island-wide outages in March and
   CEB warnings that cuts could last into 2027.
2. **Free checking.** Every contact number is verified on WhatsApp, and every listing is reviewed before it goes live
   and shows what was checked. Competitors charge for a verified badge. Police warned in 2025–2026 about scams on
   Facebook and WhatsApp, which is where most rentals are advertised now.
3. **List by WhatsApp.** A landlord sends photos and the address, and we list it in Sinhala, Tamil or English. No other
   portal does this, and it is how most of our current listings arrived.
4. **Free to list, with no limit.** ikman charges for most rentals worth advertising (above about LKR 10,000/month).
5. **Extra reach for each listing.** Listings also go to our Facebook, Instagram and TikTok pages, with the owner's
   consent, and the listing page shows the combined views.
6. **One clear focus.** We only do rentals, short or long-term, not sales or vehicles.

## 3. Weaknesses

1. **Almost no listings.** There are 4 live listings, against thousands on ikman and LankaPropertyWeb. The filters
   mostly return empty results until that changes.
2. **No audience yet.** The Facebook page has 81 followers, and renters go where the listings already are.
3. **No proven income.** Nothing is for sale yet, and the broker model isn't defined.
4. **Our message is out of step.** The website still says "no commission", "no middlemen" and "100% free" in several
   places, which clashes with brokers being a main income source.
5. **Some quality gaps.**
   - Listing 48 shows the landlord's personal email as the publisher name.
6. **Small team, big competitors.** ikman and LankaPropertyWeb have years of trust, search ranking and sales staff.

**Not a strength any more:** "no commission" or "no brokers". Brokers are a planned income source. In Sri Lanka they
usually charge the landlord about one month's rent, and on the older homes covered by the Rent Act that charge is
illegal.

---

## 4. How to make the strengths stronger

Every action should also bring in listings, since listings are what's holding the other strengths back.

### 4.1 Search built for Sri Lanka
- **Fill in the details for landlords.** When a listing comes in by WhatsApp, ask one follow-up question about power,
  water and fiber, so every listing has them.
- **Market the filters through real searches.** For example, "Houses with solar in Nugegoda" or "Fiber + generator
  apartments in Colombo", as Facebook posts and area pages on the site that Google can find.
- **Use power cuts as the hook.** Whenever an outage is in the news, post "homes that stay on in a power cut".

### 4.2 Free checking
- **Show the checks more clearly.** Put a visible "WhatsApp verified" or "Reviewed by Easy Rent" stamp on every card and
  every social post.
- **Turn checking into broker trust.** Offer a free "Verified agent" badge, which LankaPropertyWeb charges for.
- **Publish simple scam-safety tips** ("never pay an advance before you see the house"). That builds the trust ikman
  and Facebook groups don't have.

### 4.3 List by WhatsApp
- **Make this the main way of getting listings.** Put the WhatsApp number (077 071 1939) everywhere: page bio, posts,
  the website, and the invite comment under Facebook group adverts (`lib/imports/invite.ts`).
- **Offer brokers a bulk deal:** "Send us all your properties on WhatsApp, we list them."

### 4.4 Free to list
- **Go after ikman's paying advertisers.** Target landlords and brokers who pay ikman to list rentals above about
  LKR 10,000 a month, with "list here free, no limit".

### 4.5 Extra reach
- **Turn on the WhatsApp performance reports** (`enableLandlordReports`, currently off). The weekly "your listing got X
  views" message brings landlords back.
- **Send owners their numbers.** Tell them "your house was seen by N people on Facebook, Instagram and Easy Rent".
  They'll share it, and their friends list too.

### 4.6 Focus on rentals, short or long-term
- **Stay a rentals-only site.** Short stays are welcome (decided 2026-11-28; listings carry a `temporary` flag and
  renters can filter on it). What keeps the site clear is no sales, no vehicles, no general classifieds.

---

## 5. If you only do three things this month

1. **Sign up 5–10 brokers by WhatsApp** to bring in stock fast.
2. **Post the invite comment under Facebook group adverts every day.**
3. **Turn on landlord reports** so the people who list stay.

## 6. Open items

- **Website copy.** Rewrite the "no commission", "no middlemen" and "100% free" lines (`lib/free-copy.ts`,
  `free-promise-section`, `founding-landlord-cta`, `trust-signals`, `for-landlords-section`, `how-it-works`) and the
  matching section of CLAUDE.md. Deferred 2026-11-28.
- **Listing 48.** It shows the landlord's personal email as the publisher name. Deferred 2026-11-28.
- **Broker onboarding.** Decide how a broker account is set up (a landlord account or a business account) before the
  broker push starts.
- **Facebook kit.** Images and captions are in `marketing/facebook/`, already rewritten without commission claims.

## One-line positioning

> **The rental site built for Sri Lanka: search by power backup, water and fiber, every number checked on WhatsApp, and
> listing is as easy as sending photos.**

---

## Sources

- [ikman: Houses for rent in Colombo](https://ikman.lk/en/ads/colombo/house-rentals) (filters and broker ads, checked 2026-11-28)
- [LankaPropertyWeb: Properties for rent](https://www.lankapropertyweb.com/rentals/index.php) (filters, checked 2026-11-28)
- [LankaPropertyWeb agent verification programme (Daily Mirror, 2018)](https://www.pressreader.com/sri-lanka/daily-mirror-sri-lanka/20180324/282024737803414)
- [LankaPropertyWeb: membership benefits](https://www.lankapropertyweb.com/membership-benefits/)
- [house.lk competitors and background (Ahrefs)](https://ahrefs.com/websites/house.lk/competitors)
- [Similarweb: LankaPropertyWeb competitors, March 2026](https://www.similarweb.com/website/lankapropertyweb.com/competitors/)
- [ikman: Sell or rent your property](https://ikman.lk/en/sell-property)
- [Ada Derana: widespread power outages amid CEB union action](https://www.adaderana.lk/news.php?nid=119578)
- [The Island: power cuts till 2027 unless capacity increases](https://island.lk/power-cuts-till-2027-unless-generation-capacity-is-increased/)
- [Ada Derana: police warn of rising social-media scams](https://www.adaderana.lk/news/109912/police-warn-of-rising-social-media-based-financial-scams-targeting-sri-lankans)
- [Sunday Times: property scams in Sri Lanka and how to avoid them](https://www.sundaytimes.lk/online/features/feature-property-scams-in-sri-lanka-and-how-to-avoid-them/5-1129068)
- [Colombo Realtors FAQ: broker fees](https://colomborealtors.lk/frequently-asked-questions/)
- [Rent Act, Laws of Sri Lanka](https://www.srilankalaw.lk/revised-statutes/volume-vii/1032-rent-act.html)
