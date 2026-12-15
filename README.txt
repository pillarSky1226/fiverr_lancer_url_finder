Fiverr Lancer Checker v1.3.0  (Chrome / Edge, Manifest V3)

INSTALL
1. Unzip this folder.
2. Chrome: open chrome://extensions   |  Edge: open edge://extensions
3. Turn on "Developer mode".
4. Click "Load unpacked" and select the unzipped folder.
5. Pin the extension (puzzle icon -> pin). Click the icon -> the panel opens on the right side.

USE
- Sign in to fiverr.com and open lancer profile pages in tabs (as many as you like).
- Click the extension icon. Set your requests (country / max time difference / their local-time window).
- Click "Scan opened tabs" (auto-scan also runs when a Fiverr tab finishes loading).
- Click a lancer's name to jump to that tab. "Download .xls" saves name, username, country, time, URL.
- Only opened fiverr.com tabs are checked. Your PC time zone (Japan) is used automatically.

UPDATING FROM v1.0: open chrome://extensions (or edge://extensions), remove the old version
(or replace the folder and press the reload icon), then load this folder again.

NEW IN v1.1.0
- Counter of opened lancer profiles (panel + number badge on the toolbar icon).
- Country dropdown (one country at a time) with "+ Add" and "Delete" for countries you created.
- Selecting a country auto-sets the possible UTC time zone range. A lancer matches only if their
  profile country AND their local time zone fit. The range can be edited ("Reset" restores default).
- Old manual time filters moved to "Extra filters (optional)".

NEW IN v1.2.0
- Click a result (anywhere on the card) to go to that lancer's profile page tab (opens it if the tab was closed).
- Verified lancers (Top Rated / Vetted Pro badge) are hidden from results and the .xls (checkbox to turn off).
- Lancers whose local time cannot be read are listed as CANDIDATE instead of being rejected.
- Fixed time zone calculation: the lancer's UTC offset is now computed from UTC time (e.g. a US lancer = UTC-6,
  difference from a UTC+9 PC = -15h). The lancer's local time is compared with the time expected for the country
  on their profile (built from your PC clock); if it is off by more than "Allowed time error" the lancer is rejected.

NEW IN v1.2.1
- A profile page with no local time at all is always added to the candidate list (unless its country is
  clearly different from the one you selected). Such pages are also no longer skipped by the page reader.

NEW IN v1.2.2
- Gig pages (fiverr.com/username/gig-name) are now checked too. The seller's country is read from the gig page;
  gig pages have no local time, so such lancers are listed as CANDIDATE (unless the country differs from the one
  you selected). If the same lancer's profile page is also open, the profile page (with local time) is used.

NEW IN v1.3.0
- Number of reviews range (the number in parentheses next to the star rating, e.g. 5.0 (182)).
  Set "from" and/or "to"; lancers outside the range are rejected. If the count cannot be read,
  the lancer is a candidate. Rating and review count are shown on each card and saved in the .xls.
