# Instagram Data Export — Complete Structure & Schema Guide

> **Purpose:** Reference specification for Gemini Web (or any LLM / developer) to accurately understand, parse, query, and build analytics (e.g., an *Instagram Wrapped* app/dashboard) on this Instagram data export **without** needing the raw 77 MB archive uploaded directly.
>
> **Privacy note:** This document contains **structure, schemas, counts, date ranges, and verified quirks only**. Sensitive personal values (emails, phone numbers, IP addresses, GPS coordinates, cookies, device IDs, synced contacts, private message bodies, and third-party usernames) are intentionally omitted or replaced with placeholders.

---

## 1. Export Overview & Quick Facts

| Property | Value |
| --- | --- |
| **Root folder** | `instagram-roy_galaxy.dev-2026-12-26-ReAOO2W2/` (also present as `.zip` archive alongside it) |
| **Account handle (export owner)** | `roy_galaxy.dev` |
| **Export format** | **HTML** (NOT JSON!) — Meta's "HTML download" format |
| **Requested date range** | `2025-12-26T14:48Z` to `2026-12-26T14:48Z` (1 year; note some files hold older lifetime data or shorter 7–30 day rolling windows) |
| **Generated timestamp** | `2026-12-26T15:00Z` (see **Timezone Trap** below!) |
| **Total size** | **77.02 MB** across **434 files** and **177 directories** |
| **Encoding** | Clean UTF-8 (HTML meta charset UTF-8). **No Latin-1 mojibake** (unlike Instagram JSON exports!). Contains real Unicode (emojis, Devanagari, Cyrillic, Arabic, Japanese, mathematical styled fonts) plus standard HTML entities (`&#039;`, `&quot;`, `&#064;` for `@`, `&amp;`). |
| **Entry point** | `start_here.html` (links to 70 top-level pages; **0 broken links**) |
| **Unreferenced media** | **0** — every single media/PDF/extensionless file (239 total) is linked from at least one HTML file. |

### File Type Breakdown

| Extension | Count | Total Size | Notes |
| --- | ---: | ---: | --- |
| `.html` | 184 | 48.46 MB | 1 index (`start_here.html`) + 70 category pages + 92 DM threads + 19 off-Meta app pages + 2 AI conversation threads |
| `.jpg` | 169 | 9.03 MB | Profile photo (1) + DM photo attachments (168) |
| `.mp4` | 53 | 17.72 MB | User stories (15) + recently deleted reels (6) + DM video & audio/voice-note attachments (32) |
| `.png` | 11 | 1.66 MB | Instagram logo (1) + `other_content` image (1) + digital item icons (6) + DM images (3) |
| `.webp` | 3 | 0.07 MB | DM stickers/images |
| *(no extension)* | 2 | 0.04 MB | Inside one DM thread's `photos/` folder — verified **JPEG** by magic bytes (`FFD8FF`) |
| `.pdf` | 1 | 0.04 MB | Single PDF attachment inside one DM thread's `files/` folder |
| `.txt` | 11 | ~0 MB | `no-data.txt` placeholders (exact text: `You have no data in this section`) |

> **⚠️ CRITICAL TIMEZONE TRAP (`UTC-8` Fixed Year-Round)**
> Every human-readable timestamp displayed in HTML text (e.g., `Dec 22, 2026 10:43 am`) is offset **fixed UTC−8** — **both in winter AND summer (no DST shift!)** — even though Meta's `<aside>` header confusingly prints `"UTC"` after the displayed time.
>
> Verified directly from `login_activity.html` (`<h2>` ISO UTC vs table `Time`):
> - Summer: `2026-08-07T10:49:34+00:00` → displayed as `Aug 07, 2026 2:49 am` (`−8:00`)
> - Winter: `2026-12-22T18:43:34+00:00` → displayed as `Dec 22, 2026 10:43 am` (`−8:00`)
> - Header: `<time datetime="2026-12-26T15:00Z">Saturday, December 26, 2026 at 7:00 AM UTC</time>` (`−8:00`)
>
> **Conversion rules for scripts:**
> - Displayed time → **UTC**: add **`+8:00`**
> - Displayed time → **IST (`UTC+5:30`)**: add **`+13:30`**
> - **All date ranges in this guide** reflect the raw displayed timestamps as stored in HTML (UTC−8), except ISO timestamps from `<time datetime>` or `<h2>` in login/logout files.

---

## 2. Complete Directory Tree

```text
instagram-roy_galaxy.dev-2026-12-26-ReAOO2W2/
├── start_here.html                                         # Root navigation page (70 links)
├── files/
│   └── Instagram-Logo.png                                  # Header logo used by all HTML pages
├── media/
│   ├── other/                                              # 15 .mp4 (stories) + 1 .jpg (profile photo)
│   ├── posts/                                              # 1 .png (linked by media/other_content.html)
│   └── reels/                                              # 6 .mp4 (linked by media/recently_deleted_content.html)
├── ads_information/
│   ├── ads_and_topics/                                     # 4 HTML files
│   └── instagram_ads_and_businesses/                       # 3 HTML files (incl. 1.1 MB advertisers list)
├── apps_and_websites_off_of_instagram/
│   └── apps_and_websites/
│       ├── your_activity_off_meta_technologies.html        # Index linking 19 app files
│       └── your_activity_off_meta_technologies/            # 19 per-app HTML files (<slug>_<id>.html)
├── connections/
│   ├── contacts/                                           # 1 HTML file (synced_contacts.html)
│   └── followers_and_following/                            # 6 HTML files
├── logged_information/
│   ├── link_history/                                       # 1 HTML file
│   ├── past_instagram_insights/                            # 4 HTML files
│   ├── policy_updates_and_permissions/                     # no-data.txt
│   └── recent_searches/                                    # 3 HTML files
├── personal_information/
│   ├── autofill_information/                               # no-data.txt
│   ├── device_information/                                 # 1 HTML file
│   ├── information_about_you/                              # 2 HTML files
│   ├── meta_account/                                       # 1 HTML file (same <main> as security/ copy)
│   └── personal_information/                               # 8 HTML files
├── preferences/
│   ├── settings/                                           # no-data.txt
│   └── your_topics/
│       └── your_ads_see_more/
│           └── see_less_topics.html                        # 1 HTML file (note: "your_ads_see_more/" is a subdir)
├── security_and_login_information/
│   └── login_and_profile_creation/                         # 7 HTML files
└── your_instagram_activity/
    ├── ai/                                                 # no-data.txt
    ├── avatars_store/                                      # no-data.txt
    ├── comments/                                           # 2 HTML files
    ├── edits/                                              # 1 HTML file (Meta Edits app onboarding)
    ├── events/                                             # no-data.txt
    ├── fundraisers/                                        # no-data.txt
    ├── gifts/                                              # 1 HTML file (Stars transfers)
    ├── instants/                                           # no-data.txt
    ├── likes/                                              # 2 HTML files
    ├── media/                                              # 4 HTML files
    ├── messages/
    │   ├── chats.html                                      # Index linking 91 Instagram DM threads
    │   ├── threads_app_chats.html                          # Index linking 1 Threads App DM thread
    │   ├── ai_conversations.html                           # Index linking 2 AI mailbox threads
    │   ├── ai_conversations/                               # 2 HTML files (threadformailbox<id>_<id>.html)
    │   ├── photos/                                         # 5 shared media files (3 .jpg, 2 .webp) used by 2 threads
    │   └── inbox/                                          # 92 thread directories (<slug>_<thread_id>/)
    │       └── <thread_folder>/
    │           ├── message_1.html                          # Always single-part (NO message_2.html anywhere)
    │           ├── photos/                                 # Present in 15 threads (incl. 2 extensionless JPEGs)
    │           ├── audio/                                  # Present in 6 threads (.mp4 voice notes)
    │           ├── videos/                                 # Present in 4 threads (.mp4 videos)
    │           └── files/                                  # Present in 1 thread (1 .pdf)
    ├── meta_spark/                                         # no-data.txt
    ├── monetization/                                       # 1 HTML file
    ├── other_activity/                                     # 1 HTML file (digital items)
    ├── posts/
    │   └── media/your_posts/                               # 6 .png icons (NOT posts — linked by digital items!)
    ├── reports/                                            # 1 HTML file (bug reports)
    ├── saved/                                              # 2 HTML files
    ├── shared_access/                                      # no-data.txt
    ├── shopping/                                           # 2 HTML files
    ├── story_interactions/                                 # 3 HTML files (incl. 21.1 MB stories_viewed.html)
    ├── subscriptions/                                      # no-data.txt
    └── threads/                                            # 4 HTML files
```

### Empty / No-Data Sections (11 folders)
All 11 contain only `no-data.txt` (32 bytes: `You have no data in this section`):
- `logged_information/policy_updates_and_permissions/`
- `personal_information/autofill_information/`
- `preferences/settings/`
- `your_instagram_activity/ai/`
- `your_instagram_activity/avatars_store/`
- `your_instagram_activity/events/`
- `your_instagram_activity/fundraisers/`
- `your_instagram_activity/instants/`
- `your_instagram_activity/meta_spark/`
- `your_instagram_activity/shared_access/`
- `your_instagram_activity/subscriptions/`

---

## 3. Global HTML Template & CSS Class Reference

Every `.html` file shares the exact same Meta boilerplate:

- Lines 1–14: Inline `<style>` block (Facebook/Meta CSS classes).
- Line 15+: `<body class="_5vb_ _2yq _a7o5">` containing:
  - `<div class="_as_0">` — fixed header with `<img src="files/Instagram-Logo.png">` resolved via `<base href="../../">` (or `""` for `start_here.html`, `../../../` for `see_less_topics.html`).
  - `<header class="_as-_ _a70a">` — contains `<h1>` (page/thread title), optional `<p class="_a70f">` (subtitle), and `<aside role="contentinfo" class="_aoaa">` (generation time & requested range).
  - `<main class="_a706" role="main">` — **all actual records live here.**

### Key Recurring CSS Selectors (Important for Parsing!)

| Selector | Meaning | Caveat |
| --- | --- | --- |
| `main._a706 > div.pam._3-95._2ph-._a6-g.uiBoxWhite.noborder` | **Top-level record card** | **ALWAYS select direct children (`main > div.pam...`)!** This exact class string is ALSO reused recursively inside nested sub-cards (hashtags, owners, advertisers, events, reactions). |
| `div._3-94._a6-o` | **Card timestamp** | Format: `Mon DD, YYYY H:MM am/pm` (lowercase `am`/`pm`), fixed UTC−8. |
| `h2._3-95._2pim._a6-h._a6-i` | **Card/section header** | In DMs: **sender display name** (or `"Group Invite Link: On"`). In nested cards: `"Owner"`, `"Hashtags"`, `"Brand partner"`, `"Media"`, `"Messages"`, etc. In `following.html`: username. |
| `h2._a6-h` | **Index/metadata header** | Used in `chats.html`, `threads_app_chats.html`, `ai_conversations.html`, `your_activity_off_meta_technologies.html`, and group chat `"Participants: ..."` cards. |
| `td._a6_q` (also `td._2pin._a6_q`) | **Key / field label cell** | Two patterns: (a) **Two-cell row**: `<tr><td class="_a6_q">Label</td><td class="_2piu _a6_r">Value</td></tr>` (b) **Colspan-2 stacked cell**: `<tr><td colspan="2" class="_a6_q">Label<div>Value</div></td></tr>`. |
| `td._2piu._a6_r` (also `td._2pin._2piu._a6_r`) | **Value cell** | Paired with two-cell `td._a6_q`. |
| `div._a6-p` / `div._3-95._a6-p` | **Card body wrapper** | Contains either a `<table>`, plain text `<div>`s, or nested cards. |
| `ul._a6-q > li > span` | **DM message reactions** | Text concatenates emoji(s) + reactor display name (e.g., `❤🍁Name`) with **no delimiter**. |

---

## 4. Complete File-by-File Schema Catalog

> **Note on "Top Cards":** Count of direct child cards under `<main>` (`main > div.pam...`).
> **Note on Date Ranges:** Displayed HTML timestamps (UTC−8). `—` means no date stamps in card bodies.

### 4.1 `your_instagram_activity/`

#### Likes & Saved
| Path | Size | Top Cards | Date Range | Structure / Fields | Links / Media |
| --- | ---: | ---: | --- | --- | --- |
| `likes/liked_posts.html` | 741 KB | **367** | `2025-12-28` → `2026-12-26` | Nested card + `<table>`: `URL`, `Caption` (optional, 350/367), nested `Hashtags` → `Name` list, nested `Owner` → `{URL (optional), Name (optional, 150), Username (363)}`, footer timestamp. | 367 IG URLs (**289** `/reel/`, **78** `/p/`) |
| `likes/liked_comments.html` | 17 KB | **9** | `2026-01-26` → `2026-12-23` | Flat card: `h2` = commenter username, link + timestamp. | 9 `instagram.com` URLs |
| `saved/saved_posts.html` | 1.9 MB | **809** | `2025-12-28` → `2026-12-26` | Same nested schema as `liked_posts.html`: `URL`, `Caption` (833 label hits — some nested), `Hashtags`, `Owner` (`Username` 798, `Name` 600, `URL`), footer timestamp. | 809 IG URLs (**773** `/reel/`, **36** `/p/`) |
| `saved/saved_collections.html` | 205 KB | **11** | `2024-08-17` → `2026-09-10` | Per collection: `Name`, `Type` (`Default`, etc.), `Privacy` (`Private`, etc.), `Update time`, nested `Media` array (each with `URL`, `Caption`, `Hashtags`, `Owner`). **Watch out:** nested `Owner` tables also use the label `Name`. | 79 `instagram.com` URLs |

#### Story Interactions
| Path | Size | Top Cards | Date Range | Structure / Fields | Links / Media |
| --- | ---: | ---: | --- | --- | --- |
| `story_interactions/stories_viewed.html` | **21.15 MB** | **10,551** | `2026-11-26` → `2026-12-26` *(30-day window!)* | Nested card schema: `URL`, `Caption`, `Hashtags` (7,021), `Owner` (10,551; `Username` 10,346, `Name` 5,681), `Brand partner` (9), `Title` (3), footer timestamp. **⚠️ See quirk in §7: 10,550 of 10,551 URLs are `/reel/`, NOT `/stories/`!** | 10,551 IG URLs (**10,550** `/reel/`, **1** `/video/`, **0** `/stories/`) |
| `story_interactions/story_likes.html` | 324 KB | **237** | `2025-12-31` → `2026-12-25` | Nested card schema: `URL`, `Caption` (optional, 70), `Owner` (`Username` 237, `Name` 50), footer timestamp. | 237 `instagram.com` URLs |
| `story_interactions/polls.html` | 44 KB | **10** | `2026-01-11` → `2026-07-23` | `Option 1`..`Option 4` (3–4 options), font sizes, `Color`, `Question`, `Anonymous poll`, `Type`, `Expiration time` (optional), `URL`, `Caption`, `Hashtags`, `Owner`. | 10 `instagram.com` URLs |

#### Comments & Gifts
| Path | Size | Top Cards | Date Range | Structure / Fields | Links / Media |
| --- | ---: | ---: | --- | --- | --- |
| `comments/post_comments_1.html` | 28 KB | **26** | `2026-02-02` → `2026-12-22` | Empty `<a target="_blank"><img src=""></a>` placeholder + stacked `<table>`: `Comment`, `Media Owner` (25/26), `Time`. **No post URL is exported!** | 0 links, 26 empty `<img>` |
| `comments/hype.html` | 16 KB | **2** | `2026-06-11` → `2026-10-28` | Same layout as `post_comments_1.html` (story hype comments). | 0 links, 2 empty `<img>` |
| `gifts/your_stars_transfers.html` | 25 KB | **10** | `2026-04-07` → `2026-09-04` | `Transfers from your wallet`, `Units transferred`, `Type`, `Status`, `Creation Time`, `Update Time`, `Primary transfer`, `Your transfer ID`. | — |

#### Media (User-Created)
| Path | Size | Top Cards | Date Range | Structure / Fields | Links / Media |
| --- | ---: | ---: | --- | --- | --- |
| `media/profile_photos.html` | 15 KB | **1** | `2026-01-17` | Profile photo card + timestamp. | 1 local `.jpg` in `media/other/` |
| `media/stories.html` | 32 KB | **15** | `2025-12-31` → `2026-10-24` | `h2` caption (where present) + video + metadata table + timestamp. | 15 local `.mp4` in `media/other/` |
| `media/recently_deleted_content.html` | 43 KB | **6** | `2026-12-17` → `2026-12-21` | Full creation metadata table: `Media`, `Caption`, `Hashtags`, `Creation time`, `Update time`, `Time zone offset when created`, `Publish mode`, `Latitude`/`Longitude`, `File size in bytes`, `Original width`/`height`, `Is audio muted`, `Marked as AI generated`, `Has collaborators`, `Draft`, `Published`, `Remixes allowed`, etc. | 6 local `.mp4` in `media/reels/` |
| `media/other_content.html` | 20 KB | **2** | `2026-01-17` → `2026-06-06` | Similar creation metadata table (`Media`, `Latitude`/`Longitude`, dimensions, size, flags, `Update time`). | 1 `.png` in `media/posts/`, 1 `.jpg` in `media/other/` |

#### Threads & Other Activity
| Path | Size | Top Cards | Date Range | Structure / Fields | Links / Media |
| --- | ---: | ---: | --- | --- | --- |
| `threads/followers.html` | 20 KB | **19** | `2023-07-06` → `2026-10-09` | Flat card: `h2` = display name, `www.threads.com` link + timestamp. | 19 `threads.com` URLs |
| `threads/following.html` | 26 KB | **40** | `2023-07-06` → `2026-12-26` | Same format as `threads/followers.html`. | 40 `threads.com` URLs |
| `threads/personal_information.html` | 16 KB | **1** | `2023-07-06` | `Username`, `Name`, `Bio`, `Profile Links`, `Private Account`, `Onboarding Time`, badge eligibility flags. | — |
| `threads/threads_viewed.html` | 46 KB | **62** | `2026-12-19` → `2026-12-26` | Flat table card: `Author`, `Time`, `URL`. **⚠️ All 62 URLs point to `www.instagram.com`, with 29 overlapping `posts_viewed.html`!** | 62 `instagram.com` URLs |
| `edits/personal_information.html` | 15 KB | **1** | `2026-02-24` | `Onboarding Time` (Meta Edits app). | — |
| `monetization/eligibility.html` | 15 KB | **1** | — | `Product Name`, `Decision`. | — |
| `other_activity/your_ownership_of_digital_items.html` | 24 KB | **6** | `2023-08-04` → `2024-12-24` | `Quantity`, `Status`, `Active`, `Revoked`, `Type` (all `FREE`), `Item`, `Grace period (seconds)`, `Validation status`, `Creation`/`Grant`/`Update`/`Last updated time`. | 6 local `.png` in `your_instagram_activity/posts/media/your_posts/` |
| `reports/bug_reports.html` | 15 KB | **1** | — | `Description`, `Submission time`. | — |
| `shopping/checkout_payment_information.html` | 16 KB | **1** | `2023-12-01` | `Region`, `Name`, `Primary email`, `Emails`, `Update time`. *(Sensitive)* | — |
| `shopping/recently_viewed_items.html` | 15 KB | **1** | — | `Product names`. | — |

#### Messages Index & AI Conversations *(see §5 for full `inbox/` deep dive)*
| Path | Size | Top Cards | Structure / Fields |
| --- | ---: | ---: | --- |
| `messages/chats.html` | 33 KB | **91** | Index: `h2` = contact/group display name wrapped in `<a href=".../message_1.html">`. |
| `messages/threads_app_chats.html` | 15 KB | **1** | Index linking 1 Threads App DM inside `messages/inbox/`. |
| `messages/ai_conversations.html` | 15 KB | **2** | Index linking 2 AI mailbox HTML files. |
| `messages/ai_conversations/threadformailbox*_*.html` | 21 KB & 52 KB | **1 each** | Thread metadata (`Unread`, `Folder`, `Group join options`, mute flags, `PIN protected`, `Are you an admin?`) + nested `Messages` section (14 and 90 nested cards respectively) with `Time before message is deleted (in milliseconds)`, `Effect`, `Unsent`, `Name`, `Message`, timestamp. *(Note: both files contain 1 timestamp matching the top-level date scan: `2026-07-09` and `2026-03-26`.)* |

---

### 4.2 `connections/`
| Path | Size | Top Cards | Date Range | Structure / Fields | Links |
| --- | ---: | ---: | --- | --- | --- |
| `contacts/synced_contacts.html` | 243 KB | **560** | — | `Contact Information` (560), `First Name` (558), `Last Name` (538). *(Highly sensitive PII!)* | — |
| `followers_and_following/followers_1.html` | 18 KB | **16** | `2026-01-28` → `2026-12-15` | Flat card: `<a>username</a>` (`https://www.instagram.com/<handle>`) + `<div>timestamp</div>`. *(Note: only 16 entries here vs **151** total followers in `audience_insights.html` — reflects the 1-year export window, i.e., **new followers gained during the requested year**!)* | 16 IG profile URLs |
| `followers_and_following/following.html` | 75 KB | **194** | `2021-01-12` → `2026-12-18` | Card with `<h2>username</h2>` + `<a>https://www.instagram.com/_u/<handle></a>` + `<div>timestamp</div>`. *(Note `/_u/` path prefix!)* | 194 IG profile URLs |
| `followers_and_following/custom_lists.html` | 15 KB | **1** | `2026-03-05` | `Name`, `Update time`. | — |
| `followers_and_following/recent_follow_requests.html` | 15 KB | **1** | `2026-12-15` | `Name`, `Username`, timestamp. | — |
| `followers_and_following/blocked_profiles.html` | 15 KB | **1** | `2026-04-16` | `Name`, `Username`, timestamp. | — |
| `followers_and_following/recently_unfollowed_profiles.html` | 17 KB | **5** | `2026-11-03` → `2026-12-23` | `Name`, `Username`, `URL` (2/5), timestamp. | — |

---

### 4.3 `ads_information/`
| Path | Size | Top Cards | Date Range | Structure / Fields | Links |
| --- | ---: | ---: | --- | --- | --- |
| `ads_and_topics/ads_viewed.html` | 50 KB | **20** | `2026-12-20` → `2026-12-26` *(~7-day window)* | `URL`, `Ad library public URL` (facebook.com), `Caption`, `Owner`, `Brand partner` (1), footer timestamp. | 20 `/p/`, 1 `/_u/`, 20 `facebook.com` |
| `ads_and_topics/posts_viewed.html` | 150 KB | **62** | `2026-12-19` → `2026-12-26` *(~7-day window)* | `URL`, `Caption`, `Hashtags`, `Owner`, footer timestamp. | 62 `/p/` |
| `ads_and_topics/videos_watched.html` | 430 KB | **183** | `2026-12-19` → `2026-12-26` *(~7-day window)* | `URL`, `Caption`, `Hashtags`, `Owner`, `Brand partner` (6), `Ad library public URL` (6), footer timestamp. | 177 `/reel/`, 6 `/p/`, 6 `/_u/`, 6 `facebook.com` |
| `ads_and_topics/posts_you're_not_interested_in.html` | 57 KB | **21** | `2026-02-03` → `2026-09-20` | `Source`, `Surface`, nested `Media` (`Caption`, `Hashtags`, `Owner`, URL). | 15 `instagram.com` URLs |
| `instagram_ads_and_businesses/ad_preferences.html` | 25 KB | **1** | `2026-12-26` | Consent flags, `Change history for consent settings` (6), `Hidden ads` (`Ad title`, `Creation time`, 8). | — |
| `instagram_ads_and_businesses/advertisers_using_your_activity_or_information.html` | 1.12 MB | **1** | — | 1 table with 2 sections (*audience list uploaded* vs *website/app/store interactions*), containing **9,901** leaf advertiser name cards. | — |
| `instagram_ads_and_businesses/other_categories_used_to_reach_you.html` | 18 KB | **1** | — | `Name` list (20 nested cards of Meta ad interest categories). | — |

---

### 4.4 `apps_and_websites_off_of_instagram/`
| Path | Size | Top Cards | Date Range | Structure / Fields |
| --- | ---: | ---: | --- | --- |
| `apps_and_websites/your_activity_off_meta_technologies.html` | 19 KB | **19** | — | Index linking 19 external business/website HTML files. |
| `apps_and_websites/your_activity_off_meta_technologies/<slug>_<id>.html` (19 files) | ~16 KB each | **1 each** | `2024-12-25` → `2026-11-17` | `h2` = business name, `ID`, nested `Events` array (`ID`, `Event`, `Received on`). **Total across all 19 files: 21 events** (`PAGE_VIEW`: 14, `CUSTOM`: 4, `VIEW_CONTENT`: 2, `INITIATE_CHECKOUT`: 1). |

---

### 4.5 `logged_information/`
| Path | Size | Top Cards | Date Range | Structure / Fields | Media / Links |
| --- | ---: | ---: | --- | --- | --- |
| `link_history/link_history.html` | 18 KB | **3** | `2026-11-29` → `2026-12-23` | `Website link you visited`, `Title of website page you visited`, `Website session start time`, `Website session end time`. | — |
| `past_instagram_insights/audience_insights.html` | 18 KB | **1** | `Sep 27 - Dec 25` *(90-day snapshot)* | Single key-value table: `Followers` (**151**), `Followers Delta`, `Follows` (173), `Unfollows` (178), `Overall followers` (−5), `Follower Percentage by City` / `Country` / `Age` / `Gender`, and `Monday`–`Sunday Follower Activity` (comma-separated strings!). | — |
| `past_instagram_insights/content_interactions.html` | 17 KB | **1** | `Sep 27 - Dec 25` | `Content Interactions` (19), breakdowns for Post/Story/Video/Reels/Live + deltas, `Story Replies`, `Reels Likes`, `Reels Shares`, `Accounts engaged`, `Engaged Account By Follow Type`. | — |
| `past_instagram_insights/profiles_reached.html` | 16 KB | **1** | `Sep 27 - Dec 25` | `Accounts Reached` (79), `Followers` (81%), `Non-Followers` (19%), `Impressions` (140), `Profile visits` (34) + deltas. | — |
| `past_instagram_insights/stories.html` | 34 KB | **15** | `2025-12-31` → `2026-10-24` | Per story: `Media Thumbnail`, `Creation Timestamp`, `Navigation`, `Shares`, `Reactions`, `Accounts reached`, `Impressions`, `Forward`, `Next story`, `Exited`, `Replies`, `Back`, `Profile visits`. **Same 15 videos as `media/stories.html` — join by filename!** | 15 local `.mp4` in `media/other/` |
| `recent_searches/profile_searches.html` | 34 KB | **13** | `2026-12-11` → `2026-12-22` | `h2` = searched username, expiring `cdninstagram.com` avatar link (11/13), timestamp. | 11 CDN links (will expire!) |
| `recent_searches/recent_searches.html` | 16 KB | **2** | `2026-12-23` | `Search query`, `Update time`. | — |
| `recent_searches/word_or_phrase_searches.html` | 16 KB | **3** | `2026-12-13` → `2026-12-15` | `Search`, `Time`. | — |

---

### 4.6 `personal_information/`
| Path | Size | Top Cards | Date Range | Structure / Fields | Sensitivity |
| --- | ---: | ---: | --- | --- | --- |
| `device_information/device_camera_effects_support.html` | 17 KB | **2** | `2026-12-13` → `2026-12-20` | `Device ID`, `Metadata`, `Face Tracker Version`, `Compression`. | Medium (device ID) |
| `information_about_you/locations_of_interest.html` | 17 KB | **1** | — | List of inferred locations + `Usage explanation`. | Medium |
| `information_about_you/profile_based_in.html` | 16 KB | **1** | — | `Location`, `Region`, `City`. | Medium |
| `meta_account/your_meta_account_password_information.html` | 16 KB | **3** | `2025-10-22` → `2026-12-11` | 3× `Last update time`. **Exact `<main>` duplicate of copy under `security_and_login_information/`.** | Low |
| `personal_information/personal_information.html` | 16 KB | **1** | — | `Profile Photo` (links `media/other/*.jpg`), `Username`, `Name`, `Bio`, `Gender`, `Date of birth`, `Private Account`, `Emoji Pong High Score`. | High (DOB) |
| `personal_information/instagram_profile_information.html` | 16 KB | **1** | `2021-03-29` → `2026-12-22` | `Contact Syncing`, `First Country Code`, `Last Login`, `Last Logout`, `First Story Time`, `Last Story Time`, `Has Shared Live Video`, `Do you have any archived Reels?`. | Low–Med |
| `personal_information/instagram_friend_map.html` | 16 KB | **1** | `2026-10-10` | `Sharing audience`, `Last time you viewed Friend Map`, location reminder flag. | Low |
| `personal_information/confirmed_emails.html` | 16 KB | **2** | `2024-05-07` → `2026-12-11` | `Confirmation time`, `Update time`, `Normalized email address`, `Raw email address`. | **High (PII)** |
| `personal_information/unconfirmed_mobile_numbers.html` | 15 KB | **1** | `2026-12-11` | `Update time`, `Phone number`. | **High (PII)** |
| `personal_information/meta_account.html` | 21 KB | **1** | `2024-02-17` | Linked accounts: `Facebook profile`, `Meta AI/Horizon/devices`, `Instagram profiles`, `Threads profiles`, `Shared services`, `WhatsApp account`. | **High (PII)** |
| `personal_information/profile_changes.html` | 17 KB | **4** | `2026-06-02` → `2026-12-13` | `Changed`, `Previous value` (3/4), `New value`, `Change date`. | Low |
| `personal_information/note_and_repost_interactions.html` | 56 KB | **39** | — | Nested `Author` cards (`Username` 39, `Name` 14). No note/repost text exported here. | Low |

---

### 4.7 `preferences/`
| Path | Size | Top Cards | Date Range | Structure / Fields |
| --- | ---: | ---: | --- | --- |
| `your_topics/your_ads_see_more/see_less_topics.html` | 18 KB | **7** | `2026-10-30` → `2026-12-25` | 7 topics with `Update time` (note `<base href="../../../">` — 3 levels deep). |

---

### 4.8 `security_and_login_information/`
| Path | Size | Top Cards | Date Range | Structure / Fields | Sensitivity |
| --- | ---: | ---: | --- | --- | --- |
| `login_and_profile_creation/signup_details.html` | 15 KB | **1** | `2021-01-12` | `Username`, `IP Address`, `Time`, `Email`. | **High (PII)** |
| `login_and_profile_creation/last_known_location.html` | 15 KB | **1** | — | `Imprecise Latitude/Longitude`, `Precise Latitude/Longitude`. | **High (GPS)** |
| `login_and_profile_creation/login_activity.html` | 69 KB | **60** | `2025-12-31` → `2026-12-22` | `h2` = **exact ISO-8601 UTC timestamp** (`+00:00`), table: `Cookie Name`, `IP Address`, `Port`, `Language Code`, `Time` (UTC−8), `User Agent`. | **High (IP/Cookie)** |
| `login_and_profile_creation/logout_activity.html` | 44 KB | **37** | `2026-10-29` → `2026-12-21` | Same as `login_activity.html` (`Cookie Name` on 5/37). | **High (IP/Cookie)** |
| `login_and_profile_creation/profile_activity.html` | 195 KB | **123** | `2025-12-31` → `2026-12-22` | `Type`, `Last Login`, `IP address`, `Port number`, `Device ID`, `Cookie`, `App`, `App version`, `User Agent`, `Language`, `Details`, `Previous/New value` (10), `Email address` (3). | **High (PII)** |
| `login_and_profile_creation/profile_status_changes.html` | 17 KB | **6** | `2026-10-30` → `2026-11-02` | `Time`, `Activation Type` (deactivations/reactivations). | Low |
| `login_and_profile_creation/your_meta_account_password_information.html` | 16 KB | **3** | `2025-10-22` → `2026-12-11` | Identical `<main>` to `personal_information/meta_account/` copy. | Low |

---

## 5. Deep Dive: Direct Messages (`your_instagram_activity/messages/inbox/`)

### Aggregate Statistics (Verified Across All 92 Threads)

| Metric | Count / Value |
| --- | ---: |
| **Total thread folders in `inbox/`** | **92** (`91` indexed in `chats.html` + `1` Threads App DM indexed in `threads_app_chats.html`) |
| **Multi-part threads (`message_2.html`, etc.)** | **0** (every single thread fits in one `message_1.html`) |
| **Total top-level cards** | **44,086** = **44,081 actual messages** + **5 metadata cards** (4 group `Participants:` / `Group Invite Link:` headers + 1 in the Threads App DM) |
| **Message date range (displayed, UTC−8)** | `2025-12-26 09:47` → `2026-12-26 06:34` |
| **Group chats (explicit `Participants:` header)** | **2** (each with 4 participants; largest has **9,330** messages!) |
| **Reactions (`ul._a6-q > li`)** | **11,734** |
| **Shared IG links (`/reel/`, `/p/`, `/stories/`)** | **17,059** *(~39% of all messages are shared posts/reels!)* |
| **Embedded media tags** | **185** `<img>`, **13** `<video>`, **22** `<audio>` |
| **PDF attachments** | **1** (`files/<id>.pdf` in 1 thread) |
| **Folder naming pattern** | `<sanitized_display_name>_<numeric_thread_id>/message_1.html` |
| **Extensionless image files** | **2** inside one thread's `photos/` folder (verified **JPEG**, referenced correctly in its `message_1.html`) |
| **Shared `messages/photos/` folder** | **5** files (`3 .jpg`, `2 .webp`) referenced directly from 2 threads |
| **Threads with >2 unique `<h2>` sender names** | **3** (the 2 group chats, plus 1 one-on-one thread where a sender's display name changed or included a system/other heading — **always check for `Participants:` card to detect group chats**, not just `len(senders) > 2`!) |
| **Threads with non-ASCII chars (emoji/Unicode)** | **69 of 92** (0 with mojibake) |

### Distribution (Top 10 Threads — Anonymized)

| Rank | Approx. Size | Messages | Type | Span | Shared IG Links | Images / Videos / Audio |
| ---: | ---: | ---: | --- | --- | ---: | --- |
| 1 | 5.70 MB | 9,330 | Group (4) | Dec 2025 → Dec 2026 | 5,980 | 9 / 2 / 2 |
| 2 | 3.14 MB | 6,082 | 1:1 | May 2026 → Dec 2026 | 2,788 | 4 / 0 / 4 |
| 3 | 1.61 MB | 5,283 | 1:1 | Dec 2025 → Oct 2026 | 278 | 14 / 0 / 0 |
| 4 | 2.19 MB | 4,706 | 1:1 | Dec 2025 → Dec 2026 | 1,709 | 26 / 2 / 2 |
| 5 | 1.74 MB | 4,642 | 1:1 | Feb 2026 → Dec 2026 | 806 | 64 / 6 / 10 |
| 6 | 2.00 MB | 3,882 | 1:1 | Dec 2025 → Dec 2026 | 1,757 | 18 / 1 / 0 |
| 7 | 1.21 MB | 2,448 | 1:1 | Dec 2025 → Nov 2026 | 961 | 5 / 1 / 0 |
| 8 | 0.62 MB | 1,593 | 1:1 | Dec 2025 → Dec 2026 | 291 | 18 / 1 / 1 |
| 9 | 0.71 MB | 1,245 | Group (4) | Dec 2025 → Apr 2026 | 659 | 0 / 0 / 0 |
| 10 | 0.62 MB | 1,190 | 1:1 | Dec 2025 → Dec 2026 | 367 | 1 / 0 / 0 |

*(The remaining 82 threads hold **3,680** messages combined; every thread has ≥ 1 message.)*

### Anonymized DOM Skeletons for `message_1.html`

**Ordering:** **Reverse chronological** (newest message at the top of `<main>`, oldest at the bottom).

1. **Group Metadata Cards** *(only in group chats, NO timestamp div!)*:
```html
<div class="pam _3-95 _2ph- _a6-g uiBoxWhite noborder">
  <h2 class="_a6-h">Participants: UserA, UserB and UserC</h2>
</div>
<div class="pam _3-95 _2ph- _a6-g uiBoxWhite noborder">
  <h2 class="_3-95 _2pim _a6-h _a6-i">Group Invite Link: On</h2>
  <div class="_a6-p"><a target="_blank" href="https://ig.me/j/...">https://ig.me/j/...</a></div>
</div>
```

2. **Plain Text Message Card**:
```html
<div class="pam _3-95 _2ph- _a6-g uiBoxWhite noborder">
  <h2 class="_3-95 _2pim _a6-h _a6-i">Sender Display Name</h2>
  <div class="_3-95 _a6-p">
    <div><div></div><div>Message text here</div><div></div><div></div></div>
  </div>
  <div class="_3-94 _a6-o">Dec 24, 2026 7:49 pm</div>
</div>
```

3. **Shared Reel / Post Attachment Card**:
```html
<div class="pam _3-95 _2ph- _a6-g uiBoxWhite noborder">
  <h2 class="_3-95 _2pim _a6-h _a6-i">Sender Display Name</h2>
  <div class="_3-95 _a6-p">
    <div>
      <div></div>
      <div>Sender sent an attachment.</div>
      <div><div>
        <div>Original post caption (may be empty)</div>
        <div>creator_username</div>
        <div><a target="_blank" href="https://www.instagram.com/reel/<CODE>/?id=<MEDIA_ID>_<OWNER_ID>">...</a></div>
      </div></div>
      <div></div>
    </div>
  </div>
  <div class="_3-94 _a6-o">Dec 25, 2026 12:06 am</div>
</div>
```
*(Note: When the owner sent it, the boilerplate text reads `"You sent an attachment."` — useful for distinguishing sent vs received even without matching display name!)*

4. **Reactions Block** *(inside message body when present)*:
```html
<ul class="_a6-q"><li><span>❤️SenderName</span></li></ul>
```
*(No separator between emoji sequence and reactor name!)*

---

## 6. Cross-File Relationships & Join Keys

| Join Key | Files That Can Be Joined | Example Use Case |
| --- | --- | --- |
| **Instagram Post/Reel shortcode** (e.g., `DhX4qJoRtYS` from `/reel/<code>/` or `/p/<code>/`) | `stories_viewed.html`, `liked_posts.html`, `saved_posts.html`, `saved_collections.html`, `videos_watched.html`, `posts_viewed.html`, `ads_viewed.html`, `inbox/*/message_1.html` *(strip `?id=...` query params!)* | Reels you **viewed AND liked AND saved AND shared** in DMs! |
| **Creator / Profile `username`** | All engagement files above + `story_likes.html`, `post_comments_1.html`, `liked_comments.html`, `followers_1.html`, `following.html`, `recently_unfollowed_profiles.html`, `profile_searches.html`, `note_and_repost_interactions.html` | Top creators across every interaction type; mutuals vs non-followers *(note: `followers_1.html` only covers this year's 16 new followers, not all 151!)* |
| **Local media filename** (e.g., `media/other/<id>.mp4`) | `your_instagram_activity/media/stories.html` ↔ `logged_information/past_instagram_insights/stories.html` | Pair your 15 story videos with their reach, impressions, replies, and forward/exit stats |
| **Thread folder / `chats.html` vs `threads_app_chats.html`** | `chats.html` (91) + `threads_app_chats.html` (1) → `inbox/<folder>/message_1.html` | Filter Instagram DMs vs Threads App DMs cleanly |
| **URL path type** | `/reel/` vs `/p/` vs `/video/` vs `/_u/` | Separate Reels vs feed Posts/Carousels vs profile links |

---

## 7. Critical Quirks & Gotchas (Must Handle in Code!)

1. **HTML, NOT JSON:** Any generic tutorial/script using `json.load()` will fail. Parse HTML DOM with `BeautifulSoup(..., "lxml" or "html.parser")` in Python, or `cheerio` / streaming regex/HTML parser in Node.js.
2. **Fixed `UTC−8` Display Timezone (NO DST):** Always add **`+8:00`** for UTC or **`+13:30`** for IST (`UTC+5:30`). Ignore the literal `"UTC"` string inside `<aside>`.
3. **`stories_viewed.html` is actually Reels (and huge!):**
   - File size: **21.15 MB**, **10,551** records, **100,878** nested cards.
   - **10,550 of 10,551** URLs are `/reel/` (1 is `/video/`, **0** are `/stories/`!).
   - Covers **only the last 30 days** (`2026-11-26` → `2026-12-26`). Don't extrapolate it as a full-year count without labeling it clearly as a 30-day snapshot!
   - Loading it with naive `html.parser` can be slow; prefer streaming / `lxml` / `cheerio` or pre-splitting on top-level cards.
4. **Different Retention Windows Across Files:**
   - **Full year (requested):** `liked_posts`, `saved_posts`, `story_likes`, `messages/inbox/*`, `login_activity`, `profile_activity`, `post_comments_1`, `media/stories`.
   - **90-day snapshot (`Sep 27 – Dec 25`):** `audience_insights`, `content_interactions`, `profiles_reached`.
   - **30-day window:** `stories_viewed` (`Nov 26 – Dec 26`), `link_history` (`Nov 29 – Dec 23`).
   - **~7-day window (`Dec 19 – Dec 26`):** `posts_viewed`, `videos_watched`, `ads_viewed`, `threads_viewed`.
   - **Lifetime / older than 1 year:** `following` (since `2021-01-12`), `signup_details` (`2021-01-12`), `threads/followers` & `following` (since `2023-07-06`), `saved_collections` (since `2024-08-17`), `digital_items` (2023–2024), `off_meta` (since `2024-12-25`).
   - **`followers_1.html` trap:** Contains only **16** entries (`2026-01-28` → `2026-12-15`) while `audience_insights.html` reports **151 total followers**. So `following.html` − `followers_1.html` is **NOT** your true "who doesn't follow me back" list!
5. **Misleading Folder Name `posts/media/your_posts/`:** Contains 6 `.png` **free digital item icons** linked from `your_ownership_of_digital_items.html`. There is **no** `posts_1.html` (no regular feed posts exported).
6. **Recursive CSS Class Trap:** `class="pam _3-95 _2ph- _a6-g uiBoxWhite noborder"` is used for **both** top-level records and nested sub-cards (`Owner`, `Hashtags`, `Media`, `Brand partner`). Using `.find_all("div", class_=...)` without `recursive=False` on `<main>` will massively overcount records!
7. **`saved_collections.html` Duplicate Label `Name`:** Inside each collection card, the label `Name` is used for **both** the collection name and each saved item's `Owner` name. Read collection-level `Name` only from the direct outer `<table>`.
8. **`threads_viewed.html` Mirrors IG Links:** All 62 URLs point to `www.instagram.com` (not `threads.com`), with 29 overlapping `posts_viewed.html` in the exact same `Dec 19 – Dec 26` window.
9. **DM Thread Metadata Cards:** Two group chat threads contain 5 extra cards total (`Participants:` and `Group Invite Link:`) that lack `<div class="_3-94 _a6-o">`. Filter for the timestamp div to get exactly **44,081** messages.
10. **DM Display Name ≠ Username & Reaction Concatenation:** Senders appear as their **display name** (which may contain emojis/styled Unicode fonts or change over time), and reactions concatenate emoji + reactor name with no delimiter.
11. **Extensionless JPEGs in One DM Thread:** `photos/1520119749882620` and `photos/1647213643643715` are valid JPEGs lacking `.jpg` — serve with `image/jpeg` MIME type if rendering in a web UI.
12. **Comment Posts Lack URLs:** `post_comments_1.html` and `hype.html` have empty `<img src="">` tags and no post URLs (only `Comment`, `Media Owner`, and `Time`).
13. **Duplicate Password Info File:** `personal_information/meta_account/your_meta_account_password_information.html` and `security_and_login_information/login_and_profile_creation/your_meta_account_password_information.html` have identical `<main>` contents.
14. **Expiring Avatar URLs:** `profile_searches.html` links directly to `scontent-*.cdninstagram.com`, which expire over time.
15. **Query Strings on Shared DM Links:** Strip `?id=...` and trailing slashes when normalizing IG URLs to match shortcodes across files.

---

## 8. Recommended Parsing Strategy (Quick Reference)

### Python (`beautifulsoup4` + `lxml`)
```python
from datetime import datetime, timedelta
from bs4 import BeautifulSoup
import re

CARD_CLASS = "pam _3-95 _2ph- _a6-g uiBoxWhite noborder"
IST_OFFSET = timedelta(hours=13, minutes=30)  # Export display is fixed UTC-8 year-round

def parse_ig_time_to_ist(text: str) -> datetime:
    # Example: "Dec 26, 2026 6:21 am"
    dt = datetime.strptime(text.strip(), "%b %d, %Y %I:%M %p")
    return dt + IST_OFFSET

def normalize_ig_shortcode(url: str) -> str | None:
    m = re.search(r"instagram\.com/(?:reel|p|video)/([^/?#]+)", url)
    return m.group(1) if m else None

def top_level_cards(html_path: str):
    with open(html_path, "r", encoding="utf-8") as f:
        soup = BeautifulSoup(f.read(), "lxml")
    main = soup.find("main")
    # IMPORTANT: recursive=False prevents grabbing nested Owner/Hashtags cards!
    return [c for c in main.find_all("div", recursive=False) if "uiBoxWhite" in c.get("class", [])]
```

### Parsing Tip for 21 MB `stories_viewed.html`
- Use `lxml` (C-backed, much faster than `html.parser`) or stream/split `<main>` chunks in Node.js before extracting `URL`, `Caption`, `Hashtags`, `Owner` (`Username`/`Name`), and timestamp.
- Convert the extracted data **once** into normalized JSON/CSV/SQLite so downstream web UIs (like an Instagram Wrapped) load instantaneously instead of re-parsing 48 MB of HTML.

---

## 9. Privacy & Sensitive Files Checklist

**Do NOT paste or upload these raw files to Gemini Web or commit them to a public repo:**
- `connections/contacts/synced_contacts.html` (560 personal contacts)
- `personal_information/personal_information/confirmed_emails.html`
- `personal_information/personal_information/unconfirmed_mobile_numbers.html`
- `personal_information/personal_information/personal_information.html` (date of birth)
- `personal_information/personal_information/meta_account.html`
- `your_instagram_activity/shopping/checkout_payment_information.html`
- `security_and_login_information/login_and_profile_creation/last_known_location.html` (GPS coords)
- `security_and_login_information/login_and_profile_creation/login_activity.html` (IPs, cookies)
- `security_and_login_information/login_and_profile_creation/logout_activity.html` (IPs, cookies)
- `security_and_login_information/login_and_profile_creation/profile_activity.html` (IPs, device IDs, cookies, emails)
- `security_and_login_information/login_and_profile_creation/signup_details.html` (IP, email)
- `personal_information/device_information/device_camera_effects_support.html` (device IDs)
- `your_instagram_activity/messages/inbox/*` & `ai_conversations/*` (private conversations & media)

*(If building an Instagram Wrapped locally, keep raw data parsing strictly local and commit only code or anonymized aggregate stats.)*

---

## 10. Quick Map: Which File Answers Which Analytics Question?

| Wrapped / Analytics Feature | Source File(s) | Key Caveat |
| --- | --- | --- |
| Total DMs sent/received & top friends/groups | `messages/inbox/*/message_1.html` + `chats.html` | Filter out 5 metadata cards; separate Threads App DM (1) |
| Most shared Reels/creators in DMs | `messages/inbox/*/message_1.html` | Strip `?id=...`; match `"You sent an attachment."` vs `"<name> sent"` |
| DM activity heatmap (hour × day in IST) | `messages/inbox/*/message_1.html` | **Add +13:30** (fixed UTC−8 → IST) |
| Top liked creators & hashtags (full year) | `likes/liked_posts.html` | 367 items (289 reels, 78 posts) |
| Top saved creators, hashtags & collections | `saved/saved_posts.html`, `saved/saved_collections.html` | 809 saved posts + 11 collections (careful with nested `Name`) |
| Reels binge count & late-night scroll habit (last 30 days) | `story_interactions/stories_viewed.html` | **10,550 reels (30-day window only!)**; add +13:30 for IST |
| Story likes sent (full year) | `story_interactions/story_likes.html` | 237 story likes |
| Poll responses | `story_interactions/polls.html` | 10 polls |
| Own story performance | `media/stories.html` + `past_instagram_insights/stories.html` | Join on `.mp4` path |
| Account reach, audience cities/age/gender (90 days) | `past_instagram_insights/*.html` | Snapshot: `Sep 27 – Dec 25` |
| Recent 7-day feed/video/ad consumption | `ads_and_topics/{posts_viewed,videos_watched,ads_viewed}.html` | Only ~7 days (`Dec 19 – Dec 26`) |
| Ad targeting footprint | `advertisers_using_your_activity_or_information.html`, `other_categories_used_to_reach_you.html` | 9,901 advertisers, 20 categories |
| Account timeline / deactivations / logins | `signup_details.html`, `profile_status_changes.html`, `login_activity.html` | `login_activity` has exact UTC ISO in `<h2>` |
| Comments & hype given | `comments/post_comments_1.html`, `comments/hype.html` | No post URLs available |
| Off-Meta tracking summary | `apps_and_websites_off_of_instagram/...` | 19 businesses, 21 events |
| Threads profile & connections | `your_instagram_activity/threads/*.html` | Note `threads_viewed.html` quirk (§7.8) |
