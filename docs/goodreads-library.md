# My Library

The bookcase opens a spatial view of the existing 3D shelves. The selected Goodreads shelf loads after arrival. Step back and Escape return to the saved camera position and orbit target.

## Configure the bookshelf

1. Apply `supabase/migrations/20261212120000_room_library.sql` to the existing Amir's Room project.
2. Open Content Studio → Library. Paste the full public Goodreads profile URL from the address bar. It has the form `https://www.goodreads.com/user/show/123456-your-name`.
3. Choose the visible categories. For Favorites, enter the shelf slug that Goodreads uses in its shelf URL. Check **Open My Library from the bookshelf** and save.
4. Keep updating books, ratings and reviews on Goodreads. The website stores one settings row in the existing Supabase database. The public reader can only obtain the settings of a visible library. The Studio write policy uses the existing owner check.

The Goodreads script runs in an isolated frame when a visitor selects a category. Each category has a separate widget ID. The application verifies the returned shelf and member before showing the widget because testing found that reusing a widget ID could return an earlier shelf. Goodreads controls the entries, covers, ratings and public review excerpts. The room requests up to five entries at a time and uses Goodreads' browser cache behavior. There is no separate book storage. Visitors can use the profile link for the complete collection, or when the widget is unavailable. The same link is available in link-only mode.

Goodreads documents the official [website widget](https://www.goodreads.com/blog/show/1278-managing-your-goodreads-author-settings?content_type=author_blogs) and its [custom bookshelf widget](https://www.goodreads.com/blog/show/217-two-new-widgets-a-reader-widget-and-a-custom-widget). The account widget settings are available after signing in on Goodreads. The old developer API is [closed to new keys](https://www.goodreads.com/group/show/8095-goodreads-developers). No currently documented public bookshelf feed or general profile embed was verified for this use.

## Verification

- With a public test profile, WebKit loaded four distinct official shelves, including books, their cover thumbnails, authors, links, ratings and public review excerpts where present. Mobile WebKit emulation opened the real bookshelf via touch. Tests verified camera restoration, Escape from the widget, no widget request during room startup, the link-only mode and the blocked-widget fallback. The public test profile appears only in test fixtures and evidence.
- Goodreads sent a non-script error response to the headless Chromium request. In that run the room showed the working profile fallback. Standard Chrome and Android Chrome user-agent HTTP checks received JavaScript responses. Those checks cannot establish headed browser rendering.
- A local Postgres test exercised the owner/non-owner and anonymous behavior. The migration was applied to the live Supabase project. Its row-level security is enabled, anonymous users have no direct access to the settings table, and the public endpoint returns no settings until the owner enables the library. Goodreads shelf edits were not made to a third party's profile during testing.
- Actual cover images are displayed inside the official widget. The modeled book spines remain the room's authored artwork.
