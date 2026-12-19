# Mobile species reading

Below the existing 800px breakpoint the species explorer becomes a full-height screen. The map and navigation are hidden without removing the Leaflet instance. Other panels and desktop layout remain unchanged. The card image and line spacing are increased. The sheet close button returns to the normal map.

Each card has an explicit “Καταγραφές στον χάρτη” action. It retains the species explorer, closes the sheet, hides point information and displays the map with a compact species-specific availability notice. The back button restores the same explorer without resetting its category, search, loaded cards or scroll position. Dismissing the notice restores normal navigation. No approved release exists today; the notice explicitly distinguishes unavailable data from absence of a species. No raw GBIF occurrence calls, unreviewed coordinates, invented markers, or changes to publication policy. Real aggregate display requires a separately approved fixed release under the spatial reactivation plan.

Browser regression checks cover full-screen mobile bounds, desktop layout, explicit map transition, selected species, return to card and absence of occurrence requests/markers, with existing five viewport sizes. Physical iPhone Safari verification remains pending.
