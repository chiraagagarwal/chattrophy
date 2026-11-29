(() => {
  const $ = (id) => document.getElementById(id);
  const drop = $("drop");
  const fileInput = $("file");
  const makeButton = $("make");
  const status = $("status");
  let sourceText = "";
  let setupPeople = [];
  let setupStep = 0;
  let setupValues = { groupName: "", period: "all", names: {}, customAwards: [] };
  let deckIndex = 0;
  let deckAnimating = false;

  function openSetup() {
    const messages = parseMessages(sourceText);
    setupPeople = [...new Set(messages.map((message) => message.name))];
    if (messages.length < 2 || setupPeople.length < 2) {
      toast("I found too few dated messages or participants. Use an export with timestamps and at least two people.");
      return;
    }
    setupValues = { groupName: "", period: "all", names: Object.fromEntries(setupPeople.map((name) => [name, name])), customAwards: [] };
    setupStep = 0;
    $("uploadPanel").classList.add("hidden"); $("setupPanel").classList.remove("hidden");
    $("step1").classList.remove("active"); $("step2").classList.add("active"); $("step3").classList.remove("active");
    renderSetupQuestion();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function addCustomAward() {
    setupValues.customAwards.push({ title: "", winner: "" });
    renderSetupQuestion();
    $("questionContent").querySelector(".custom-row:last-child input")?.focus();
  }

  function captureSetupQuestion() {
    if (setupStep === 0) setupValues.groupName = $("groupName")?.value.trim() || "";
    if (setupStep === 1) setupValues.period = $("periodChoice")?.value || "all";
    if (setupStep === 2) {
      for (const input of $("namesFields").querySelectorAll("input")) setupValues.names[input.dataset.originalName] = input.value.trim() || input.dataset.originalName;
    }
    if (setupStep === 3) {
      setupValues.customAwards = [...$("customAwards").querySelectorAll(".custom-row")].map((row) => ({ title: row.querySelector("input").value.trim(), winner: row.querySelector("select").value })).filter((award) => award.title && award.winner);
    }
  }

  function renderSetupQuestion() {
    const content = $("questionContent"); content.replaceChildren();
    const questions = [
      ["First, what’s your group called?", "Give your award night a name. You can leave this blank.", "🏷️"],
      ["Which period should we count?", "Choose how much of this export to include in the awards.", "📅"],
      ["Who’s who?", "Names come from your export. Rename anyone for the results if you like.", "👯"],
      ["Add any custom awards?", "Make up a title and pick its winner. This is completely optional.", "🌟"],
    ];
    const [title, description, emoji] = questions[setupStep];
    const icon = document.createElement("div"); icon.className = "question-emoji"; icon.textContent = emoji;
    const heading = document.createElement("h2"); heading.textContent = title;
    const sub = document.createElement("p"); sub.className = "question-description"; sub.textContent = description;
    content.append(icon, heading, sub);
    if (setupStep === 0) content.insertAdjacentHTML("beforeend", `<div class="field question-field"><label for="groupName">Group name</label><input id="groupName" maxlength="60" placeholder="The Sunday chaos crew" value="${escapeHtml(setupValues.groupName)}"></div>`);
    if (setupStep === 1) content.insertAdjacentHTML("beforeend", `<div class="field question-field"><label for="periodChoice">Analysis period</label><select id="periodChoice"><option value="all">Everything in this export</option><option value="365">Last 12 months</option><option value="180">Last 6 months</option><option value="90">Last 3 months</option></select></div>`);
    if (setupStep === 2) {
      const names = document.createElement("div"); names.id = "namesFields"; names.className = "names-grid";
      for (const person of setupPeople) names.insertAdjacentHTML("beforeend", `<label class="name-row"><span>${escapeHtml(person)}</span><input data-original-name="${escapeHtml(person)}" aria-label="Display name for ${escapeHtml(person)}" maxlength="60" value="${escapeHtml(setupValues.names[person] || person)}"></label>`);
      content.append(names);
    }
    if (setupStep === 3) {
      const list = document.createElement("div"); list.id = "customAwards";
      for (const [index, award] of setupValues.customAwards.entries()) {
        const options = setupPeople.map((person) => `<option value="${escapeHtml(person)}" ${person === award.winner ? "selected" : ""}>${escapeHtml(setupValues.names[person] || person)}</option>`).join("");
        list.insertAdjacentHTML("beforeend", `<div class="custom-row"><input maxlength="60" aria-label="Custom award title" placeholder="Award title" value="${escapeHtml(award.title)}"><select aria-label="Custom award winner"><option value="">Choose a winner</option>${options}</select><button class="secondary remove-award" type="button" data-remove-award="${index}">Remove</button></div>`);
      }
      const add = document.createElement("button"); add.type = "button"; add.className = "secondary add-award"; add.id = "addAward"; add.textContent = "＋ Add an award"; add.onclick = () => { captureSetupQuestion(); addCustomAward(); };
      content.append(list, add);
      for (const button of list.querySelectorAll("[data-remove-award]")) button.onclick = () => { captureSetupQuestion(); setupValues.customAwards.splice(Number(button.dataset.removeAward), 1); renderSetupQuestion(); };
    }
    if (setupStep === 1) $("periodChoice").value = setupValues.period;
    $("questionCount").textContent = `Question ${setupStep + 1} of ${questions.length}`;
    $("questionPercent").textContent = `${Math.round((setupStep + 1) / questions.length * 100)}%`;
    $("questionProgress").style.width = `${(setupStep + 1) / questions.length * 100}%`;
    $("setupBack").disabled = setupStep === 0;
    $("skipQuestion").classList.toggle("hidden", setupStep === questions.length - 1);
    $("nextQuestion").classList.toggle("hidden", setupStep === questions.length - 1);
    $("analyze").classList.toggle("hidden", setupStep !== questions.length - 1);
  }

  const sample = `12/05/2025, 08:15 - Maya: Anyone up for brunch Sunday?
12/05/2025, 08:17 - Leo: Yes!
12/05/2025, 08:19 - Maya: Perfect, 11am?
12/05/2025, 08:42 - Noor: I can bring coffee ☕
12/05/2025, 23:48 - Leo: Just got home 😂
13/05/2025, 00:06 - Maya: This group never sleeps
13/05/2025, 07:02 - Noor: Good morning 🌞
13/05/2025, 12:10 - Leo: [image omitted]
13/05/2025, 12:11 - Leo: It was the best sandwich ever!!!
13/05/2025, 12:25 - Maya: 😂😂
13/05/2025, 17:30 - Noor: What time are we meeting?
13/05/2025, 17:31 - Maya: 7?
13/05/2025, 17:33 - Leo: I will be 5 min late
13/05/2025, 22:58 - Maya: Made it home safe 💜
14/05/2025, 01:10 - Leo: One more song
14/05/2025, 08:32 - Noor: Morning team!
14/05/2025, 14:04 - Maya: Here is the plan for Saturday: first we meet at the park, then grab lunch, then decide if we want to go somewhere else depending on the weather. Bring snacks, water, a jacket, and your best stories.
14/05/2025, 14:08 - Leo: This is a full itinerary 😂
14/05/2025, 14:10 - Noor: Sounds amazing!`;

  const awards = [
    ["👑", "Group leader", "Starts chats, gets replies and mentions", "leader"],
    ["🏆", "Chatterbox of the year", "Most messages", "messages"],
    ["💅", "Biggest baddie", "💅, 🔥, 😈 or “slay”", "baddie"],
    ["⚡", "Fastest thumbs", "Average reply time", "fast"],
    ["🤪", "Most mentally unstable", "CAPS, !!!, 😭 or 💀 messages", "unstable"],
    ["🦉", "Night owl", "Messages from midnight to 4:59am", "night"],
    ["🎭", "Drama queen", "“omg”, 🙄 or “I’m dead”", "drama"],
    ["🍻", "Party animal", "Drinks, bars or parties", "party"],
    ["🐓", "Early bird", "Messages before 8am", "early"],
    ["😍", "Emoji champion", "Emoji count; most-used emoji", "emoji"],
    ["🤣", "Giggler", "“haha”, “lol” or 😂", "laugh"],
    ["🤬", "Potty mouth", "Messages with a swear word", "swear"],
    ["❓", "Question machine", "Messages containing ?", "question"],
    ["📢", "Double texter", "Runs of 4+ consecutive messages", "double"],
    ["🔥", "Conversation starter", "Starts after 3+ hours of silence", "starter"],
    ["🌵", "Driest texter", "Only “ok”, “yes” or 👍", "dry"],
    ["🧊", "Conversation killer", "Message followed by 3+ hours of silence", "killer"],
    ["📣", "Hype man", "“let’s go”, !!! or 🙌 messages", "hype"],
    ["📜", "Essayist", "Average characters per message", "essay"],
    ["🎬", "Main character", "Messages starting with “I”", "main"],
    ["🗑️", "Evidence destroyer", "Deleted-message notices", "deleted"],
    ["👻", "Silent observer", "Fewest messages (read status isn’t in exports)", "silent"],
  ];

  function say(message, kind = "") {
    status.textContent = message;
    status.className = `status ${kind}`;
  }

  async function readZip(buffer) {
    const view = new DataView(buffer);
    let end = -1;
    for (let i = buffer.byteLength - 22; i >= Math.max(0, buffer.byteLength - 65557); i--) {
      if (view.getUint32(i, true) === 0x06054b50) { end = i; break; }
    }
    if (end < 0) throw new Error("Could not open that ZIP. Export the chat as .txt and try again.");
    const count = view.getUint16(end + 10, true);
    let offset = view.getUint32(end + 16, true);
    const entries = [];
    for (let i = 0; i < count; i++) {
      if (view.getUint32(offset, true) !== 0x02014b50) break;
      const method = view.getUint16(offset + 10, true);
      const size = view.getUint32(offset + 20, true);
      const nameLength = view.getUint16(offset + 28, true);
      const extraLength = view.getUint16(offset + 30, true);
      const commentLength = view.getUint16(offset + 32, true);
      const localOffset = view.getUint32(offset + 42, true);
      const name = new TextDecoder().decode(new Uint8Array(buffer, offset + 46, nameLength));
      if (name.toLowerCase().endsWith(".txt") && !name.startsWith("__MACOSX/")) entries.push({ name, method, size, localOffset });
      offset += 46 + nameLength + extraLength + commentLength;
    }
    if (!entries.length) throw new Error("No chat .txt file found in that ZIP.");
    entries.sort((a, b) => a.name.length - b.name.length);
    const entry = entries[0];
    const local = entry.localOffset;
    if (view.getUint32(local, true) !== 0x04034b50) throw new Error("Could not read the ZIP chat entry.");
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const bytes = new Uint8Array(buffer, start, entry.size);
    if (entry.method === 0) return new TextDecoder().decode(bytes);
    if (entry.method !== 8 || typeof DecompressionStream === "undefined") throw new Error("This ZIP compression is unsupported here. Try a .txt export.");
    return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
  }

  async function loadFile(file) {
    if (!file) return;
    try {
      say("Reading locally…");
      sourceText = file.name.toLowerCase().endsWith(".zip") ? await readZip(await file.arrayBuffer()) : await file.text();
      if (!sourceText.trim()) throw new Error("That file is empty.");
      const recognized = parseMessages(sourceText).length;
      makeButton.disabled = recognized === 0;
      if (recognized === 0) {
        say("I couldn't recognize WhatsApp message timestamps in this file. Use a WhatsApp chat export as .txt or .zip.", "error");
      } else {
        say(`${file.name} ready · ${recognized.toLocaleString()} messages recognized · stays on this device`, "good");
      }
    } catch (error) {
      sourceText = "";
      makeButton.disabled = true;
      say(error.message || "Could not read that export.", "error");
    }
  }

  function parseMessages(text) {
    const pattern = /^\[?(\d{1,4}[\/.-]\d{1,2}[\/.-]\d{2,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?[\s\u202f]*(?:AM|PM)?)\]?\s*(?:-\s*)?([^:]+):\s?(.*)$/i;
    const messages = [];
    let previous;
    for (const line of text.replace(/^\uFEFF/, "").split(/\r?\n/)) {
      const match = line.match(pattern);
      if (!match) { if (previous) previous.text += ` ${line.trim()}`; continue; }
      const date = match[1].replace(/[.-]/g, "/").split("/").map(Number);
      let day; let month; let year;
      if (date[0] >= 1000) { [year, month, day] = date; }
      else { [day, month, year] = date; if (month > 12) [day, month] = [month, day]; }
      if (year < 100) year += 2000;
      let time = match[2].trim();
      const meridiem = time.match(/\s?(AM|PM)$/i);
      const [rawHour, minute] = time.replace(/\s?(AM|PM)$/i, "").split(":").map(Number);
      let hour = rawHour;
      if (meridiem) {
        if (meridiem[1].toUpperCase() === "PM" && hour < 12) hour += 12;
        if (meridiem[1].toUpperCase() === "AM" && hour === 12) hour = 0;
      }
      const dateTime = new Date(year, month - 1, day, hour, minute || 0);
      if (dateTime.getFullYear() !== year || dateTime.getMonth() !== month - 1 || dateTime.getDate() !== day || hour > 23 || minute > 59) continue;
      previous = { date: dateTime, name: match[3].trim(), text: match[4] };
      messages.push(previous);
    }
    return messages.filter((message) => message.name && !Number.isNaN(message.date.getTime())).sort((a, b) => a.date - b.date);
  }

  function makePeople(messages) {
    const people = new Map();
    for (const message of messages) {
      if (!people.has(message.name)) people.set(message.name, {
        name: message.name, messages: 0, words: 0, chars: 0, startsWithI: 0,
        baddie: 0, unstable: 0, night: 0, drama: 0, party: 0, early: 0,
        emoji: 0, emojiKinds: new Map(), laugh: 0, swear: 0, question: 0,
        double: 0, starter: 0, dry: 0, killer: 0, hype: 0, deleted: 0,
        mentions: 0, repliesReceived: 0, replyTimes: [],
      });
      const person = people.get(message.name);
      const text = message.text;
      const lower = text.toLocaleLowerCase();
      person.messages++;
      person.words += text.trim() ? text.trim().split(/\s+/).length : 0;
      person.chars += [...text].length;
      if (/^\s*i\b/i.test(text)) person.startsWithI++;
      person.baddie += countMatches(text, /💅|🔥|😈|\bslay\b/giu);
      if (/[A-Z]{3,}/.test(text) || /!!!/.test(text) || /😭|💀/u.test(text)) person.unstable++;
      const hour = message.date.getHours();
      if (hour < 5) person.night++;
      if (hour < 8) person.early++;
      person.drama += countMatches(lower, /\bomg\b|🙄|\bi['’]?m dead\b/giu);
      if (/\b(?:drink|drinks|drinking|beer|wine|cocktail|pub|bar|party|partying|club|shots)\b/i.test(text)) person.party++;
      const emojis = [...text.matchAll(/\p{Extended_Pictographic}/gu)].map(([emoji]) => emoji);
      person.emoji += emojis.length;
      for (const emoji of emojis) person.emojiKinds.set(emoji, (person.emojiKinds.get(emoji) || 0) + 1);
      person.laugh += countMatches(lower, /\bhaha+\b|\blol+\b|\blmao\b|😂/giu);
      if (/\b(?:damn|hell|shit|bullshit|fuck(?:ing|ed|er|ers)?|bitch(?:es)?|asshole|crap)\b/i.test(text)) person.swear++;
      if (text.includes("?")) person.question++;
      if (/\b(?:ok(?:ay)?|yes)\b|👍/iu.test(text) && text.replace(/[.!\s]/g, "").match(/^(?:ok(?:ay)?|yes|👍)$/iu)) person.dry++;
      if (/\b(?:let['’]?s\s+go+|lets\s+go+)\b|!!!|🙌/iu.test(text)) person.hype++;
      if (/\b(?:this message was deleted|you deleted this message|message deleted|deleted message)\b/i.test(text)) person.deleted++;
    }

    let runName = null;
    let runLength = 0;
    for (let i = 0; i < messages.length; i++) {
      const current = messages[i];
      const previous = messages[i - 1];
      const next = messages[i + 1];
      const person = people.get(current.name);
      const gapBefore = previous ? (current.date - previous.date) / 60000 : Infinity;
      const gapAfter = next ? (next.date - current.date) / 60000 : Infinity;
      if (gapBefore >= 180) person.starter++;
      if (gapAfter >= 180) person.killer++;
      if (previous && previous.name !== current.name && gapBefore >= 0 && gapBefore < 1440) {
        person.replyTimes.push(gapBefore);
        people.get(previous.name).repliesReceived++;
      }
      if (current.name === runName) runLength++;
      else { if (runName && runLength >= 4) people.get(runName).double++; runName = current.name; runLength = 1; }
    }
    if (runName && runLength >= 4) people.get(runName).double++;

    for (const message of messages) {
      for (const person of people.values()) {
        if (person.name !== message.name && message.text.toLocaleLowerCase().includes(person.name.toLocaleLowerCase())) person.mentions++;
      }
    }
    return [...people.values()];
  }

  function countMatches(text, regex) { return [...text.matchAll(regex)].length; }
  function average(values) { return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : Infinity; }
  function topEmoji(person) { return [...person.emojiKinds.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "none detected"; }

  function calculateAwards(messages) {
    const people = makePeople(messages);
    const maxima = {
      starter: Math.max(1, ...people.map((person) => person.starter)),
      repliesReceived: Math.max(1, ...people.map((person) => person.repliesReceived)),
      mentions: Math.max(1, ...people.map((person) => person.mentions)),
    };
    const score = (person) => Math.round(100 * (
      0.4 * person.starter / maxima.starter +
      0.35 * person.repliesReceived / maxima.repliesReceived +
      0.25 * person.mentions / maxima.mentions
    ));
    const metrics = {
      leader: (p) => score(p), messages: (p) => p.messages, baddie: (p) => p.baddie,
      fast: (p) => p.replyTimes.length ? average(p.replyTimes) : Infinity,
      unstable: (p) => p.unstable, night: (p) => p.night, drama: (p) => p.drama,
      party: (p) => p.party, early: (p) => p.early, emoji: (p) => p.emoji,
      laugh: (p) => p.laugh, swear: (p) => p.swear, question: (p) => p.question,
      double: (p) => p.double, starter: (p) => p.starter, dry: (p) => p.dry,
      killer: (p) => p.killer, hype: (p) => p.hype,
      essay: (p) => p.chars / Math.max(1, p.messages), main: (p) => p.startsWithI,
      deleted: (p) => p.deleted, silent: (p) => p.messages,
    };
    const stats = {
      leader: (p) => `Leader score ${score(p)}/100 · ${p.starter} starts · ${p.repliesReceived} replies · ${p.mentions} mentions`,
      messages: (p) => `${p.messages.toLocaleString()} messages`,
      baddie: (p) => `${p.baddie} 💅 / 🔥 / 😈 / “slay” matches`,
      fast: (p) => Number.isFinite(average(p.replyTimes)) ? `${average(p.replyTimes).toFixed(1)} min average reply · ${p.replyTimes.length} samples` : "No reply-time samples",
      unstable: (p) => `${p.unstable} flagged messages`, night: (p) => `${p.night} messages · 00:00–04:59`,
      drama: (p) => `${p.drama} “omg” / 🙄 / “I’m dead” matches`, party: (p) => `${p.party} drink / bar / party messages`,
      early: (p) => `${p.early} messages · before 08:00`, emoji: (p) => `${p.emoji.toLocaleString()} emoji · favourite ${topEmoji(p)}`,
      laugh: (p) => `${p.laugh} laugh expressions`, swear: (p) => `${p.swear} messages with listed swear words`,
      question: (p) => `${p.question} messages with ?`, double: (p) => `${p.double} runs of 4+ consecutive messages`,
      starter: (p) => `${p.starter} starts after 3+ hours of silence`, dry: (p) => `${p.dry} “ok” / “yes” / 👍 only messages`,
      killer: (p) => `${p.killer} messages followed by 3+ hours of silence`, hype: (p) => `${p.hype} hype messages`,
      essay: (p) => `${(p.chars / Math.max(1, p.messages)).toFixed(1)} characters per message`,
      main: (p) => `${p.startsWithI} messages starting with “I”`, deleted: (p) => `${p.deleted} deleted-message notices`,
      silent: (p) => `${p.messages} messages · read status isn't available in the export`,
    };
    return awards.map(([emoji, title, description, key]) => {
      const ascending = key === "fast" || key === "silent";
      const candidates = key === "silent"
        ? [...people].sort((a, b) => a.messages - b.messages)
        : [...people].sort((a, b) => ascending ? metrics[key](a) - metrics[key](b) : metrics[key](b) - metrics[key](a));
      const winner = candidates.find((person) => Number.isFinite(metrics[key](person)) && metrics[key](person) > 0) || null;
      return { emoji, title, description, winner: winner?.name || "No clear winner", stat: winner ? stats[key](winner) : "No matching evidence in this export" };
    });
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
  }

  async function renderResults() {
    const overlay = $("loadingOverlay");
    makeButton.disabled = true;
    overlay.classList.remove("hidden");
    try {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await new Promise((resolve) => setTimeout(resolve, 180));
      let messages = parseMessages(sourceText);
      const periodDays = Number(setupValues.period);
      if (periodDays) {
        const newest = messages.at(-1)?.date?.getTime() || 0;
        const cutoff = newest - periodDays * 24 * 60 * 60 * 1000;
        messages = messages.filter((message) => message.date.getTime() >= cutoff);
      }
      const aliases = new Map(Object.entries(setupValues.names));
      messages = messages.map((message) => ({ ...message, name: aliases.get(message.name) || message.name }));
      const participants = new Set(messages.map((message) => message.name));
      if (messages.length < 2 || participants.size < 2) {
        toast("That period has too few dated messages or participants. Choose a longer period.");
        return;
      }
      const result = calculateAwards(messages);
      for (const award of setupValues.customAwards) result.push({ emoji: "🌟", title: award.title, description: "Your custom award", winner: aliases.get(award.winner) || award.winner, stat: "Picked by your group" });
      const groupName = setupValues.groupName || "Your group";
      $("resultTitle").textContent = `${groupName} awards`;
      $("record").textContent = `${participants.size} people · ${messages.length.toLocaleString()} messages · analyzed in this browser`;
      window.currentAwards = result;
      deckIndex = 0; deckAnimating = false; renderAwardDeck();
      $("setupPanel").classList.add("hidden");
      $("resultsPanel").classList.remove("hidden");
      document.body.classList.add("show-results");
      $("step1").classList.remove("active"); $("step2").classList.remove("active"); $("step3").classList.add("active");
      window.currentGroup = groupName;
    } catch (error) {
      toast(`Analysis failed: ${error?.message || "unexpected error"}. Try a WhatsApp .txt export or reload the page.`);
    } finally {
      overlay.classList.add("hidden");
      makeButton.disabled = false;
    }
  }

  function renderAwardDeck() {
    const awards = window.currentAwards || [];
    const stack = $("deckStack");
    const stage = $("awardDeck");
    if (deckIndex >= awards.length) {
      $("deckProgress").textContent = `All ${awards.length} awards revealed`;
      $("deckHint").textContent = "You revealed every award!";
      stack.innerHTML = `<span class="deck-card deck-complete"><span class="deck-complete-emoji">🎉</span><strong>Awards revealed!</strong><small>Share the chaos with your group.</small></span>`;
      stage.disabled = true;
      stage.setAttribute("aria-label", "All awards have been revealed");
      return;
    }
    const remaining = awards.length - deckIndex;
    $("deckProgress").textContent = `Award ${deckIndex + 1} of ${awards.length}`;
    $("deckHint").textContent = "Click the top card to reveal the next award";
    const layers = Math.min(3, remaining - 1);
    const backs = Array.from({ length: layers }, (_, index) => `<span class="deck-card deck-back" style="--layer-index:${layers - index}"></span>`).join("");
    const award = awards[deckIndex];
    stack.innerHTML = `${backs}<span class="deck-card deck-front"><span class="deck-medal">${award.emoji}</span><span class="deck-label">${escapeHtml(award.title)}</span><strong class="deck-winner">${escapeHtml(award.winner)}</strong><span class="deck-stat">${escapeHtml(award.stat)}</span><span class="deck-description">${escapeHtml(award.description)}</span><span class="deck-tap">TAP TO REVEAL NEXT ↓</span></span>`;
    stage.disabled = false;
    stage.setAttribute("aria-label", `Award ${deckIndex + 1} of ${awards.length}: ${award.title}, won by ${award.winner}. Click to reveal the next award.`);
  }

  async function removeTopAward() {
    if (deckAnimating || deckIndex >= (window.currentAwards || []).length) return;
    deckAnimating = true;
    const topCard = $("deckStack").querySelector(".deck-front");
    topCard?.classList.add("deck-removing");
    await new Promise((resolve) => setTimeout(resolve, 520));
    deckIndex++;
    renderAwardDeck();
    deckAnimating = false;
  }

  function reportHtml() {
    const title = escapeHtml(`${window.currentGroup} — group chat awards`);
    return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title><style>body{font:16px system-ui;background:#f7f4ff;color:#211542;max-width:1000px;margin:40px auto;padding:20px}h1{font-size:42px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}.card{background:white;border:1px solid #ded7ee;border-radius:18px;padding:18px}.e{font-size:28px}.name{color:#766c8e;margin-top:8px}.winner{font-size:21px;font-weight:900}.stat{font-size:13px;color:#766c8e}</style><h1>🏆 ${title}</h1><p>Made privately on your device · ${new Date().toLocaleDateString()}</p><div class="grid">${window.currentAwards.map((award) => `<article class="card"><div class="e">${award.emoji}</div><div class="name">${escapeHtml(award.title)}</div><div class="winner">${escapeHtml(award.winner)}</div><p class="stat">${escapeHtml(award.stat)}</p><p class="stat">${escapeHtml(award.description)}</p></article>`).join("")}</div><p>Share this file with your group. The original chat export is not included.</p>`;
  }

  function saveFile(name, blob) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob); link.download = name; link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1500);
  }

  function toast(message) {
    const node = $("toast"); node.textContent = message; node.classList.remove("hidden");
    setTimeout(() => node.classList.add("hidden"), 3200);
  }

  $("choose").onclick = () => fileInput.click();
  fileInput.onchange = () => loadFile(fileInput.files[0]);
  for (const event of ["dragenter", "dragover"]) drop.addEventListener(event, (e) => { e.preventDefault(); drop.classList.add("drag"); });
  for (const event of ["dragleave", "drop"]) drop.addEventListener(event, (e) => { e.preventDefault(); drop.classList.remove("drag"); });
  drop.addEventListener("drop", (e) => loadFile(e.dataTransfer.files[0]));
  makeButton.onclick = openSetup;
  $("setupBack").onclick = () => {
    captureSetupQuestion();
    if (setupStep > 0) { setupStep--; renderSetupQuestion(); }
    else { $("setupPanel").classList.add("hidden"); $("uploadPanel").classList.remove("hidden"); $("step1").classList.add("active"); $("step2").classList.remove("active"); }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  $("nextQuestion").onclick = () => { captureSetupQuestion(); setupStep = Math.min(setupStep + 1, 3); renderSetupQuestion(); window.scrollTo({ top: 0, behavior: "smooth" }); };
  $("skipQuestion").onclick = () => {
    if (setupStep === 0) setupValues.groupName = "";
    if (setupStep === 1) setupValues.period = "all";
    if (setupStep === 2) setupValues.names = Object.fromEntries(setupPeople.map((name) => [name, name]));
    if (setupStep === 3) setupValues.customAwards = [];
    setupStep = Math.min(setupStep + 1, 3); renderSetupQuestion(); window.scrollTo({ top: 0, behavior: "smooth" });
  };
  $("analyze").onclick = () => { captureSetupQuestion(); renderResults(); };
  $("awardDeck").onclick = removeTopAward;
  $("demo").onclick = () => { sourceText = sample; makeButton.disabled = false; say("Sample chat ready. No file needed.", "good"); };
  $("again").onclick = () => {
    sourceText = ""; fileInput.value = ""; makeButton.disabled = true; say("");
    $("resultsPanel").classList.add("hidden"); $("setupPanel").classList.add("hidden"); $("uploadPanel").classList.remove("hidden");
    document.body.classList.remove("show-results");
    setupValues = { groupName: "", period: "all", names: {}, customAwards: [] };
    $("step1").classList.add("active"); $("step2").classList.remove("active"); $("step3").classList.remove("active");
  };
  $("download").onclick = () => saveFile("group-chat-awards.html", new Blob([reportHtml()], { type: "text/html" }));
})();

