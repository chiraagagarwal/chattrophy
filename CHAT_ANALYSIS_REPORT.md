# Chat extraction and analysis report

## Scope

This report describes the current standalone implementation in `index.html` and `app.js`. It is based on code inspection, not a test run. The app is a client-side prototype; it has no backend, account system, analytics service, or persistent chat database.

## Data flow

1. The user selects or drops a WhatsApp `.txt` export or `.zip` export.
2. The browser reads the selected file into page memory using the File API.
3. For ZIP files, the app reads the ZIP central directory, chooses the shortest-path `.txt` entry outside `__MACOSX`, and decompresses it if it uses stored or DEFLATE compression.
4. The text is parsed into message records containing a timestamp, sender name, and message text.
5. Counts and derived statistics are calculated in JavaScript in the same page.
6. Results are rendered as an interactive deck of award cards. The user can download a standalone HTML report.

The app does not send the chat file or analysis results over the network. The downloadable report contains award names, winners, and summary counts, but not the original message text.

## Message extraction

The parser recognizes Android-style lines and bracketed iPhone-style lines, such as:

```text
12/05/2025, 08:15 - Maya: Anyone up for brunch Sunday?
[12/05/2025, 08:15:00] Maya: Anyone up for brunch Sunday?
```

It accepts slash, dot, or dash date separators, ISO year-first dates, 24-hour or AM/PM times, optional square brackets, optional ` - ` separators, and two- or four-digit years. The upload status reports how many message lines were recognized. Lines that do not start a new recognized message are appended to the preceding message, which handles WhatsApp multiline messages. Lines without a sender-and-message separator are ignored unless they are continuations.

For ambiguous numeric dates, it initially treats the first number as the day and second as the month, swapping them only when the second number is greater than 12. Export formats that differ from this assumption may be misdated or skipped. System-event lines are not converted into messages.

For a ZIP, only one text entry is analyzed: the shortest-path `.txt` entry. Archives containing multiple chat exports are not presented as a choice. Unsupported compression, missing `.txt` entries, or malformed archives produce an error. If the browser lacks `DecompressionStream` support for `deflate-raw`, deflated ZIPs may fail.

## Statistics used

Per participant, the app calculates:

- Number of messages and words.
- Longest message length and average words per message.
- Question marks, exclamation marks, selected laughter emoji, all pictographic emoji, and selected heart emoji.
- Occurrences of selected attachment-omission markers.
- Number of distinct active calendar days and messages by hour of day.
- A reply-time sample based on a message following a different sender, limited to gaps under 24 hours; gaps under three minutes also contribute to the “Double texter” count.
- A small positive-word count based on a fixed English keyword list.

These are lightweight heuristics. They do not understand conversation context, sarcasm, message intent, deleted content, edits, actual media files, or reply-to metadata. The reply-time calculation uses adjacency in the exported sequence, not an explicit reply relationship.

## Awards

The app presents these 22 awards, each with its observed count or score on the result card:

- **Group leader:** weighted score of conversation starts after 3+ hours (40%), replies received (35%), and name mentions (25%). Each component is normalized to the highest participant count, so the leading score is relative to the export.
- **Chatterbox:** total messages.
- **Biggest baddie:** occurrences of 💅, 🔥, 😈, or “slay”.
- **Fastest thumbs:** mean time between a participant's message and the next message from a different participant, using gaps under 24 hours. This is a proxy, not explicit reply-to data.
- **Most mentally unstable:** one flagged count per message containing an all-caps token of at least three letters, `!!!`, 😭, or 💀.
- **Night owl / Early bird:** messages from 00:00–04:59 / before 08:00.
- **Drama queen:** occurrences of “omg”, 🙄, or “I'm dead”.
- **Party animal:** messages containing English drink, bar, or party keywords.
- **Emoji champion:** pictographic Unicode code points counted in messages, plus the most frequent code point.
- **Giggler:** occurrences of “haha”, “lol”, “lmao”, or 😂.
- **Potty mouth:** messages containing a fixed list of English swear words. A message counts once even if it contains several.
- **Question machine:** messages containing `?` (a message counts once).
- **Double texter:** consecutive same-sender runs of four or more messages; each run counts once.
- **Conversation starter / Conversation killer:** messages after a 3+ hour gap / messages followed by a 3+ hour gap.
- **Driest texter:** messages whose text is only “ok”, “okay”, “yes”, or 👍 (allowing surrounding spaces and periods).
- **Hype man:** messages containing “let's go”, `!!!`, or 🙌.
- **Essayist:** average Unicode character count per message.
- **Main character:** messages starting with “I”.
- **Evidence destroyer:** recognized deleted-message notice text.
- **Silent observer:** fewest messages. Read status cannot be inferred from a text export, so the card says so.

These are transparent, playful heuristics, not reliable conclusions about personality. Keyword coverage is English-only for several awards. Emoji counting uses Unicode pictographic code points, so compound emoji may count as multiple symbols. Name mentions are case-insensitive substring matches and can include accidental matches. Date interpretation and adjacent-message reply estimates retain the limitations described above.

## Exports

- **Share page:** downloads a self-contained HTML file with the award cards and winners. The user can send that file to the group. It does not create a hosted URL.
- **Award deck:** shows awards one by one in a layered card stack. Clicking a card animates it away to reveal the next award.
- **Sample mode:** uses a hard-coded example chat and does not require selecting a file.

## Privacy and security properties

- Chat content is held in page memory while the app is open; the source file is not uploaded by this implementation.
- The app does not persist the source export to local storage or IndexedDB.
- The share-page export intentionally includes results only, not source messages.
- Clearing or closing the page discards the in-memory source text.

## Current limitations

- Only WhatsApp-style text exports are parsed; other chat formats are unsupported.
- The date parser makes a day/month assumption for ambiguous numeric dates.
- Some award names overstate what the underlying count can establish.
- The generated report is a downloadable file, not an online group link.
- The code has not been exercised against a representative set of real exports in this report; file-format edge cases remain unverified.


