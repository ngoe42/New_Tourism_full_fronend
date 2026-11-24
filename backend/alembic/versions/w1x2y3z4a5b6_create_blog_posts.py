"""create blog_posts table and seed the six posts that were hard-coded in Blog.jsx

Revision ID: w1x2y3z4a5b6
Revises: v1w2x3y4z5a6
Create Date: 2026-11-24
"""
import math
import re
from datetime import datetime, timezone

from alembic import op
import sqlalchemy as sa

revision: str = 'w1x2y3z4a5b6'
down_revision = 'v1w2x3y4z5a6'
branch_labels = None
depends_on = None

IMG = "https://images.unsplash.com/photo-{}?w=1200&q=80&auto=format&fit=crop"

SEED_POSTS = [
    {
        "title": "Best Time to Climb Kilimanjaro",
        "slug": "best-time-to-climb-kilimanjaro",
        "category": "Kilimanjaro",
        "published_at": datetime(2025, 3, 15, tzinfo=timezone.utc),
        "is_featured": True,
        "cover": "1621414050345-53db43f7e7ab",
        "alt": "Climbers walking in a line across the snow near the summit of Kilimanjaro",
        "excerpt": "Planning your Kilimanjaro summit? Here's everything you need to know about weather windows, crowds, and the ideal months to attempt Africa's highest peak.",
        "content": """Kilimanjaro can be climbed all year round, but the weather on the mountain has a big influence on how much you enjoy the trek — and on your chances of reaching Uhuru Peak.

## The two dry seasons

**January to mid-March** is warmer and generally quieter on the trails. Skies are often clear in the mornings, and there is a good chance of snow on the summit for those classic photos.

**June to October** is the most popular window. It is the longest dry spell of the year, with stable weather and excellent visibility. Nights at high camp are colder, and the most popular routes are busier, especially in July and August.

## The rainy seasons

- **The long rains (April–May)** bring heavy afternoon showers and muddy trails. Few climbers go, so the mountain is very quiet, but conditions are tough.
- **The short rains (November)** are lighter and less predictable. With good gear, November can still be a rewarding month.

## Which month is right for you?

If you want the best balance of weather and fewer people, aim for **late January, February, or September**. If your dates are fixed to the European or American summer holidays, July and August work very well — just book early.

## Tips for any season

- Choose a longer route (7–8 days) to give your body time to acclimatize. This matters more than the month you choose.
- Pack for all four seasons: the summit night can drop well below freezing at any time of year.
- Consider a full-moon departure for a beautifully lit summit night.

Talk to our team about the right route and dates for your group, and we will help you plan a climb that suits your schedule and experience.""",
    },
    {
        "title": "The Great Migration: A Season-by-Season Guide",
        "slug": "great-migration-season-by-season-guide",
        "category": "Wildlife",
        "published_at": datetime(2025, 2, 15, tzinfo=timezone.utc),
        "cover": "1516426122078-c23e76319801",
        "alt": "Safari vehicle on the savannah at sunset",
        "excerpt": "Witness one of nature's most dramatic spectacles. We break down exactly when and where to find the wildebeest migration throughout the year.",
        "content": """More than a million wildebeest, joined by zebra and gazelle, move in a great loop through the Serengeti ecosystem every year, following the rains and fresh grass. Knowing where the herds are each season is the key to seeing it.

## December to March: the calving season

The herds gather on the short-grass plains of the **southern Serengeti and Ndutu** area. Around February, hundreds of thousands of calves are born within a few weeks. Predators follow closely, so this is one of the best times for big-cat action.

## April and May: on the move

As the long rains arrive, the herds begin moving north-west through the central Serengeti. It is green, quiet, and lodges often offer lower rates.

## June and July: the Grumeti River

The migration reaches the **Western Corridor**, where the herds face their first major obstacle — the crocodile-filled Grumeti River.

## July to October: the Mara River crossings

The herds push into the **northern Serengeti**. The dramatic Mara River crossings happen in this period, although exact timing depends on the herds and can never be guaranteed.

## November: heading south again

With the short rains, the herds return south towards the plains where the cycle starts again.

## Planning tips

- The migration follows the rain, not the calendar. A good guide and flexible itinerary make the difference.
- Stay in a camp near where the herds are expected — some mobile camps move with them.
- Combine the Serengeti with Ngorongoro Crater for a complete safari.""",
    },
    {
        "title": "Zanzibar Island Hopping: The Complete Guide",
        "slug": "zanzibar-island-hopping-complete-guide",
        "category": "Beach & Island",
        "published_at": datetime(2025, 1, 15, tzinfo=timezone.utc),
        "cover": "1590523277543-a94d2e4eb00b",
        "alt": "Overwater bungalows above turquoise water in Zanzibar",
        "excerpt": "From Stone Town's spice markets to the pristine sands of Mnemba Atoll — discover every corner of the Spice Islands with our insider guide.",
        "content": """After a safari or a climb, nothing beats a few days on Zanzibar. The archipelago is about a 1.5-hour flight from Arusha, and each corner has its own character.

## Stone Town

The historic heart of Zanzibar and a UNESCO World Heritage Site. Wander narrow alleys, carved wooden doors, and busy markets. Don't miss the **Forodhani Gardens night food market** and a spice farm tour just outside town.

## The north: Nungwi and Kendwa

Beaches here are less affected by the tides, so you can swim most of the day. Expect lively sunset bars and dhow cruises.

## The east coast: Paje and Jambiani

Wide white beaches and a big tidal range. Paje is one of the best kitesurfing spots in East Africa.

## Mnemba Atoll

A protected marine area off the north-east coast with some of the best snorkeling and diving in Zanzibar. Dolphins are often seen on the way.

## Beyond the main island

- **Prison Island** — giant tortoises and a short boat ride from Stone Town.
- **Pemba Island** — wilder, greener, and excellent for experienced divers.
- **Jozani Forest** — home to the rare red colobus monkey.

## When to go

The best weather is from **June to October** and **December to February**. April and May are the wettest months.""",
    },
    {
        "title": "Packing for a Tanzania Safari: The Ultimate List",
        "slug": "packing-for-a-tanzania-safari",
        "category": "Travel Tips",
        "published_at": datetime(2024, 12, 15, tzinfo=timezone.utc),
        "cover": "1501555088652-021faa106b9b",
        "alt": "Traveller with a backpack walking through green hills",
        "excerpt": "Don't let packing stress ruin your adventure. Our experienced guides share exactly what to bring — and what to leave at home.",
        "content": """Small bush planes often limit luggage to around **15 kg in a soft-sided bag**, so packing light is a must. Here is what our guides recommend.

## Clothing

- Neutral colours: khaki, olive, beige, and brown. Avoid bright white (shows dust) and dark blue or black (attracts tsetse flies).
- Lightweight long-sleeved shirts and trousers for sun and mosquito protection.
- A warm fleece or jacket — early morning game drives and the Ngorongoro rim get surprisingly cold.
- A wide-brimmed hat and comfortable closed shoes.
- Swimwear if your lodge has a pool.

## Gear

- **Binoculars** — the single most useful item on safari. One pair per person is ideal.
- Camera with a zoom lens, spare batteries, and memory cards.
- A power bank and universal adapter (Tanzania mainly uses UK-style Type G plugs).
- Sunglasses, a small daypack, and a reusable water bottle.

## Health and documents

- Passport, visa, and travel insurance details.
- Yellow fever certificate if you are arriving from a country with risk of transmission.
- Anti-malaria tablets (talk to your doctor), insect repellent, and sunscreen.
- Any personal medication, plus a basic first-aid kit.

## What to leave at home

- Plastic bags — they are banned in Tanzania.
- Hard-shell suitcases on fly-in safaris.
- Camouflage clothing, which is reserved for the military.

Most lodges offer laundry service, so a few days' worth of clothes is usually enough.""",
    },
    {
        "title": "Ngorongoro Crater: Africa's Garden of Eden",
        "slug": "ngorongoro-crater-africas-garden-of-eden",
        "category": "Destinations",
        "published_at": datetime(2024, 11, 15, tzinfo=timezone.utc),
        "cover": "1535941339077-2dd1c7963098",
        "alt": "Elephant walking across golden grassland with hills behind",
        "excerpt": "Descend into the world's largest intact volcanic caldera, home to the densest concentration of wildlife on the planet — including the endangered black rhino.",
        "content": """Ngorongoro Crater is a vast volcanic caldera around 20 km across, with walls about 600 metres high. Its floor holds grassland, swamps, forest, and a soda lake — and an extraordinary amount of wildlife all year round.

## What you can see

- **The Big Five** — Ngorongoro is one of the best places in Tanzania to see the endangered black rhino.
- Large lion and spotted hyena populations.
- Huge herds of wildebeest, zebra, and buffalo.
- Flamingos on Lake Magadi, and hippos at the Ngoitokitok spring.

## How a crater day works

Vehicles descend into the crater in the early morning. Game drives on the floor are limited to around six hours, which is plenty to explore. A picnic lunch by the hippo pool is a highlight for many guests.

## When to visit

Wildlife stays in the crater year-round, so any month is good. **June to October** is dry with easy game viewing. **November to May** is green and beautiful, and often quieter.

## Tips

- Bring a warm layer: the crater rim sits at over 2,200 metres and early mornings are cold.
- Start early to enjoy the crater before most vehicles arrive.
- Combine with the Serengeti, Lake Manyara, or Tarangire for a classic northern circuit safari.""",
    },
    {
        "title": "Hot-Air Balloon Safari: What to Expect",
        "slug": "hot-air-balloon-safari-what-to-expect",
        "category": "Experiences",
        "published_at": datetime(2024, 10, 15, tzinfo=timezone.utc),
        "cover": "1516026672322-bc52d61a55d5",
        "alt": "Acacia tree silhouetted against sunrise over the Serengeti plains",
        "excerpt": "Floating silently over the Serengeti at dawn is a bucket-list experience like no other. Here's everything you need to know before you go.",
        "content": """A balloon flight over the Serengeti is one of the most memorable ways to see the plains — quiet, slow, and with endless views at sunrise.

## How the morning works

1. **Early pick-up** — usually around 5:00 am from your camp.
2. **Inflation and take-off** at first light, while the pilot gives a safety briefing.
3. **The flight** lasts about an hour. The pilot rises and drops with the wind, sometimes skimming just above the treetops.
4. **Champagne bush breakfast** where you land, followed by a game drive back to camp.

## What you might see

Depending on the season and location, you may float over herds of wildebeest and zebra, giraffes, elephants, hippo pools, and lions finishing a night's hunt.

## Practical tips

- **Book in advance**, especially in the busy June–October season.
- Flights depend on the weather and can be cancelled for safety reasons.
- Wear layers: it is cold before sunrise and warms up quickly.
- Baskets do not allow tripods; a camera with a medium zoom is ideal.
- There are usually age and health restrictions, so check before booking.

Ask our team to add a balloon safari to your itinerary — we will arrange it around where the herds are during your trip.""",
    },
]


def _read_time(text: str) -> int:
    return max(1, math.ceil(len(re.findall(r"\w+", text)) / 200))


def upgrade() -> None:
    blog_posts = op.create_table(
        'blog_posts',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('title', sa.String(255), nullable=False),
        sa.Column('slug', sa.String(255), nullable=False),
        sa.Column('excerpt', sa.String(600), nullable=False),
        sa.Column('content', sa.Text(), nullable=False, server_default=''),
        sa.Column('category', sa.String(100), nullable=False, server_default='Travel Tips'),
        sa.Column('cover_image_url', sa.String(1000), nullable=True),
        sa.Column('cover_image_alt', sa.String(255), nullable=True),
        sa.Column('author_name', sa.String(255), nullable=False, server_default='Nelson Tours & Safaris'),
        sa.Column('read_time_minutes', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('is_published', sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column('is_featured', sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column('published_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_blog_posts_id', 'blog_posts', ['id'])
    op.create_index('ix_blog_posts_slug', 'blog_posts', ['slug'], unique=True)
    op.create_index('ix_blog_posts_is_published', 'blog_posts', ['is_published'])
    op.create_index('ix_blog_posts_published_at', 'blog_posts', ['published_at'])

    now = datetime.now(timezone.utc)
    op.bulk_insert(blog_posts, [
        {
            "title": p["title"],
            "slug": p["slug"],
            "excerpt": p["excerpt"],
            "content": p["content"],
            "category": p["category"],
            "cover_image_url": IMG.format(p["cover"]),
            "cover_image_alt": p["alt"],
            "author_name": "Nelson Tours & Safaris",
            "read_time_minutes": _read_time(p["content"]),
            "is_published": True,
            "is_featured": p.get("is_featured", False),
            "published_at": p["published_at"],
            "created_at": now,
            "updated_at": now,
        }
        for p in SEED_POSTS
    ])


def downgrade() -> None:
    op.drop_table('blog_posts')
