/**
 * Floating 9:16 Miss Malfoy Digital Human Dialogue Viewport.
 * - 8-clip calm-first zero-cost idle chainer (idle_05..08 calm ~75%, starts on calm,
 *   >=2 calm clips between any two accent clips idle_01..04).
 * - Seamless tail-frame video simulation mode (default for static GitHub Pages / colleague demo):
 *   preloads spoken reply_01..03.mp4 -> waits for current idle clip's tail frame ->
 *   zero-flash swap with voice audio + subtitle -> zero-flash return to calm idle!
 * - Also preserves full on-demand PixVerse R2 (preset_id 365465) Agora RTC wiring when ?mode=r2.
 */

const REPLIES = [
  {
    id: "reply_01",
    label: "今晚月色不错",
    src: "./assets/reply_01.mp4",
    line: "「终于舍得推门进来了？行吧，今晚霍格沃茨的夜色不错，我就勉为其难陪你待一会儿。」",
    keywords: ["月", "夜", "进", "来", "你好", "在吗", "晚上"],
  },
  {
    id: "reply_02",
    label: "陪我专注一会儿",
    src: "./assets/reply_02.mp4",
    line: "「别东张西望了，专心做你的事。放心，我就坐在这儿，不会吵你——除非你又偷懒。」",
    keywords: ["专注", "陪", "工作", "学习", "累", "事", "忙", "偷懒"],
  },
  {
    id: "reply_03",
    label: "窗外是什么地方",
    src: "./assets/reply_03.mp4",
    line: "「窗外的黑湖和星空？哼，斯莱特林的夜色向来如此，不过有你在，倒也不算太无聊。」",
    keywords: ["窗", "湖", "星", "城堡", "霍格沃茨", "斯莱特林", "外", "哪"],
  },
];

export function createMalfoyDialogue({ onOpen, onClose } = {}) {
  const overlay = document.createElement("div");
  overlay.id = "malfoy-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "马尔福大小姐实时对话视窗");

  overlay.innerHTML = `
    <div class="malfoy-stage">
      <picture class="anchor-pic"><source srcset="./assets/loop_anchor.webp" type="image/webp" /><img class="layer anchor-bg on" src="./assets/loop_anchor.png" alt="" decoding="sync" fetchpriority="high" /></picture>
      <video id="malfoy-idleA" class="layer" muted playsinline preload="auto" poster="./assets/loop_anchor.png"></video>
      <video id="malfoy-idleB" class="layer" muted playsinline preload="auto" poster="./assets/loop_anchor.png"></video>
      <video id="malfoy-reply" class="layer reply-layer" playsinline preload="auto" poster="./assets/loop_anchor.png"></video>
      <div id="malfoy-live" class="layer live"></div>
      <div class="veil"></div>

      <div class="malfoy-top">
        <div id="malfoy-status" class="malfoy-status" data-state="idle">
          <span class="s-dot"></span>
          <span id="malfoy-status-text">零费待机 · 0 实时消耗</span>
        </div>
        <button id="malfoy-close" class="malfoy-close" type="button">× 返回宿舍</button>
      </div>
      <div id="malfoy-clip-tag" class="malfoy-clip-tag"></div>
      <div id="malfoy-caption" class="malfoy-caption" hidden></div>

      <div id="malfoy-prompts" class="malfoy-prompts" role="group" aria-label="快捷对话">
        ${REPLIES.map((r, i) => `<button type="button" data-reply-idx="${i}">${r.label}</button>`).join("")}
      </div>

      <form id="malfoy-bar" class="malfoy-bar" autocomplete="off">
        <button id="malfoy-mic" class="mic" type="button" aria-pressed="false" title="语音聆听">🎙</button>
        <input id="malfoy-text" type="text" placeholder="向马尔福大小姐开口，尾帧无缝切入回应…" />
        <button type="submit">发送</button>
        <button id="malfoy-end" class="end" type="button" hidden>挂断</button>
      </form>
    </div>
  `;
  document.body.appendChild(overlay);

  const $ = (id) => document.getElementById(id);
  const vids = [$("malfoy-idleA"), $("malfoy-idleB")];
  const replyVid = $("malfoy-reply");
  const liveEl = $("malfoy-live");
  const statusEl = $("malfoy-status");
  const statusText = $("malfoy-status-text");
  const clipTag = $("malfoy-clip-tag");
  const caption = $("malfoy-caption");
  const promptsEl = $("malfoy-prompts");
  const input = $("malfoy-text");
  const micBtn = $("malfoy-mic");
  const endBtn = $("malfoy-end");
  const closeBtn = $("malfoy-close");

  const useLiveR2 = new URLSearchParams(window.location.search).get("mode") === "r2";

  let cfg = {
    idle_clips: [
      "./assets/idle_01.mp4", "./assets/idle_02.mp4", "./assets/idle_03.mp4", "./assets/idle_04.mp4",
      "./assets/idle_05.mp4", "./assets/idle_06.mp4", "./assets/idle_07.mp4", "./assets/idle_08.mp4",
    ],
    idle_tiers: ["accent", "accent", "accent", "accent", "calm", "calm", "calm", "calm"],
    calm_probability: 0.75,
    idle_timeout_s: 45,
  };

  const blobs = {};
  let preloaded = false;
  let preloadPromise = null;
  let isOpen = false;
  let idleStarted = false;
  let rafId = 0;
  let front = 0;
  let curClip = -1;
  let switching = false;
  let state = "idle";
  let pendingReply = null;
  let playingReply = false;
  let cycleIdx = 0;

  const committed = [];
  const played = [];
  const simLog = [];

  function setStatus(s, text) {
    state = s;
    statusEl.dataset.state = s;
    statusText.textContent = text || ({
      idle: "零费待机 · 0 实时消耗",
      waiting: "将在当前动作尾帧无缝切入…",
      speaking: "R2 实时回应中 · 视频模拟",
      connecting: "正在接通 R2 实时流…",
      live: "R2 实时对话中",
      error: "接通失败 · 已退回零费待机",
    })[s];
    const busy = s === "waiting" || s === "speaking";
    promptsEl.querySelectorAll("button").forEach((b) => { b.disabled = busy; });
  }

  let captionTimer = null;
  function say(t, ms = 0) {
    caption.textContent = t;
    caption.hidden = !t;
    clearTimeout(captionTimer);
    if (t && ms) captionTimer = setTimeout(() => { caption.hidden = true; }, ms);
  }

  // Sequential, low-priority background cache (1 clip at a time) — never blocks playback.
  let bgStarted = false;
  async function loadConfigOnce() {
    if (!useLiveR2) return;
    try {
      const r = await fetch("./api/config");
      if (r.ok) {
        const j = await r.json();
        if (j.idle_clips) j.idle_clips = j.idle_clips.map((u) => (u.startsWith("/") ? "." + u : u));
        cfg = { ...cfg, ...j };
      }
    } catch {}
  }
  async function backgroundCache(priority = []) {
    if (bgStarted) return;
    bgStarted = true;
    await loadConfigOnce();
    const urls = [...new Set([...priority, ...REPLIES.map((r) => r.src), ...cfg.idle_clips])];
    for (const u of urls) {
      if (blobs[u]) continue;
      try {
        const r = await fetch(u);
        if (!r.ok) throw new Error(r.status);
        blobs[u] = URL.createObjectURL(await r.blob());
      } catch {
        blobs[u] = u;
      }
    }
    preloaded = true;
  }

  function tierOf(k) {
    const t = cfg.idle_tiers && cfg.idle_tiers[k];
    return t || (k >= 4 ? "calm" : "accent");
  }

  function pickNext(forceCalm = false) {
    const n = cfg.idle_clips.length;
    const calm = [], accent = [];
    for (let i = 0; i < n; i++) (tierOf(i) === "calm" ? calm : accent).push(i);
    const prev = committed.length ? committed[committed.length - 1] : -1;
    let calmSince = 0;
    for (let j = committed.length - 1; j >= 0; j--) {
      if (tierOf(committed[j]) === "accent") break;
      calmSince++;
    }
    const accentAllowed = !forceCalm && committed.length > 0 && calmSince >= 2;
    const wantAccent = accentAllowed && accent.length > 0 && Math.random() >= (cfg.calm_probability ?? 0.75);
    const pool = wantAccent ? accent : (calm.length ? calm : accent);
    let choices = pool.filter((k) => k !== prev);
    if (!choices.length && pool === accent) choices = calm.filter((k) => k !== prev);
    if (!choices.length) choices = pool;
    const k = choices[Math.floor(Math.random() * choices.length)];
    committed.push(k);
    return k;
  }

  /** Load the upcoming clip into the hidden back buffer only after the visible clip is fully buffered. */
  function preloadBackWhenReady(visible, back) {
    const visibleClip = visible.dataset.clip;
    whenFullyBuffered(visible).then(() => {
      if (!isOpen || playingReply) return;
      if (visible.dataset.clip !== visibleClip || vids[front] !== visible) return;
      if (back.dataset.next === undefined) return;
      loadInto(back, Number(back.dataset.next)).then(() => backgroundCache());
    });
  }

  function whenFullyBuffered(v, timeoutMs = 12000) {
    return new Promise((res) => {
      let done = false;
      const fin = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        v.removeEventListener("progress", check);
        v.removeEventListener("ended", fin);
        res();
      };
      const check = () => {
        try {
          // (readyState can read 4 before the whole file arrived on non-range servers, so check buffered range)
          if (v.duration && v.buffered.length && v.buffered.end(v.buffered.length - 1) >= v.duration - 0.2) fin();
        } catch {}
      };
      const timer = setTimeout(fin, timeoutMs);
      v.addEventListener("progress", check);
      v.addEventListener("ended", fin);
      check();
    });
  }

  function waitReady(v, timeoutMs = 10000) {
    return new Promise((res) => {
      if (v.readyState >= 2) return res(true);
      let done = false;
      const fin = (ok) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        v.removeEventListener("loadeddata", onOk);
        v.removeEventListener("canplay", onOk);
        v.removeEventListener("error", onErr);
        res(ok);
      };
      const onOk = () => fin(true);
      const onErr = () => fin(false);
      const timer = setTimeout(() => fin(v.readyState >= 2), timeoutMs);
      v.addEventListener("loadeddata", onOk);
      v.addEventListener("canplay", onOk);
      v.addEventListener("error", onErr);
    });
  }

  function loadInto(v, k) {
    const src = blobs[cfg.idle_clips[k]] || cfg.idle_clips[k];
    if (v.dataset.clip === String(k) && v.readyState >= 2 && !v.error) return Promise.resolve(true);
    v.dataset.clip = String(k);
    v.preload = "auto";
    v.src = src;
    const p = waitReady(v);
    v.load();
    return p;
  }

  function loadReplyVideo(reply) {
    const src = blobs[reply.src] || reply.src;
    if (replyVid.dataset.replyId === reply.id && replyVid.readyState >= 2 && !replyVid.error) return Promise.resolve(true);
    replyVid.dataset.replyId = reply.id;
    replyVid.src = src;
    const p = waitReady(replyVid, 15000);
    replyVid.load();
    return p;
  }

  function waitFirstFrame(v) {
    return new Promise((res) => {
      if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(() => res());
      else setTimeout(res, 40);
    });
  }

  let boundaryWaiters = [];
  function onClipBoundary() {
    const w = boundaryWaiters;
    boundaryWaiters = [];
    w.forEach((fn) => fn());
  }
  function nextBoundary(maxMs) {
    return new Promise((res) => {
      let done = false;
      const fin = () => { if (!done) { done = true; res(); } };
      boundaryWaiters.push(fin);
      if (maxMs) setTimeout(fin, maxMs);
    });
  }

  /** Seamless tail-frame swap from current idle clip into spoken reply clip. */
  async function enterReply(reply) {
    if (!isOpen) return;
    playingReply = true;
    const a = vids[front];
    const b = vids[1 - front];
    try {
      const ok = await loadReplyVideo(reply);
      if (!ok && replyVid.readyState < 2) throw new Error("reply video failed to load");
      replyVid.muted = false;
      replyVid.currentTime = 0;
      await replyVid.play().catch(async () => {
        // Fallback if browser autoplay policy blocks unmuted playback
        replyVid.muted = true;
        await replyVid.play().catch(() => {});
      });
      await waitFirstFrame(replyVid);
      replyVid.classList.add("on");
      a.classList.remove("on");
      a.pause();

      setStatus("speaking");
      clipTag.textContent = reply.id + " · spoken";
      say(reply.line, 0);
      simLog.push({ event: "enter_reply", id: reply.id, at: Date.now() });

      // Preload a guaranteed calm clip into back buffer for seamless return
      const nextCalm = pickNext(true);
      b.dataset.next = String(nextCalm);
      whenFullyBuffered(replyVid).then(() => {
        if (isOpen && playingReply && b.dataset.clip !== String(nextCalm)) loadInto(b, nextCalm);
      });
    } catch (e) {
      console.error("enterReply failed", e);
      playingReply = false;
      setStatus("idle");
      say("");
    }
  }

  /** Seamless tail-frame return from spoken reply back into calm idle loop. */
  async function exitReply() {
    if (!playingReply || switching) return;
    switching = true;
    const b = vids[1 - front];
    const nk = Number(b.dataset.next ?? pickNext(true));
    try {
      if (b.dataset.clip !== String(nk)) await loadInto(b, nk);
      b.currentTime = 0;
      await b.play().catch(() => {});
      await waitFirstFrame(b);
      b.classList.add("on");
      replyVid.classList.remove("on");
      replyVid.pause();

      front = 1 - front;
      curClip = nk;
      played.push(nk);
      playingReply = false;
      setStatus("idle");
      say("");
      clipTag.textContent = "idle 0" + (nk + 1) + " · " + tierOf(nk);
      simLog.push({ event: "return_calm", clip: nk, at: Date.now() });

      const nn = pickNext();
      vids[1 - front].dataset.next = String(nn);
      preloadBackWhenReady(b, vids[1 - front]);
    } finally {
      setTimeout(() => { switching = false; }, 120);
    }
  }

  replyVid.addEventListener("ended", () => {
    if (isOpen && playingReply) exitReply();
  });

  async function swap() {
    if (switching || !isOpen || playingReply) return;
    switching = true;
    try {
      if (pendingReply) {
        const rep = pendingReply;
        pendingReply = null;
        await enterReply(rep);
        return;
      }
      const a = vids[front], b = vids[1 - front];
      const nk = Number(b.dataset.next ?? pickNext());
      if (b.dataset.clip !== String(nk)) await loadInto(b, nk);
      b.currentTime = 0;
      await b.play().catch(() => {});
      await waitFirstFrame(b);
      b.classList.add("on");
      a.classList.remove("on");
      a.pause();
      front = 1 - front;
      curClip = nk;
      played.push(nk);
      clipTag.textContent = "idle 0" + (nk + 1) + " · " + tierOf(nk);
      const nn = pickNext();
      a.dataset.next = String(nn);
      preloadBackWhenReady(b, a);
    } finally {
      setTimeout(() => { switching = false; }, 120);
    }
    onClipBoundary();
  }

  function watchLoop() {
    if (!isOpen) return;
    if (playingReply) {
      if (!replyVid.paused && replyVid.duration && replyVid.duration - replyVid.currentTime <= 0.06) {
        exitReply();
      }
    } else {
      const a = vids[front];
      if (!a.paused && a.duration && a.duration - a.currentTime <= 0.06) swap();
    }
    rafId = requestAnimationFrame(watchLoop);
  }

  vids.forEach((v) => v.addEventListener("ended", () => {
    if (isOpen && !playingReply && v === vids[front]) swap();
  }));

  async function startIdle() {
    // Instant, non-blocking: stream the first calm clip natively (HTTP range + faststart),
    // the anchor <img> underneath keeps Miss Malfoy visible until the first frame arrives.
    if (!isOpen) return;
    if (!idleStarted) {
      idleStarted = true;
      const k = pickNext(true);
      curClip = k;
      const a = vids[front];
      a.muted = true;
      const ready = loadInto(a, k);
      a.play().catch(() => {});
      const ok = await ready;
      if (!isOpen) return;
      if (!playingReply) await a.play().catch(() => {});
      const reveal = () => { if (isOpen && !playingReply) a.classList.add("on"); };
      if (a.requestVideoFrameCallback) a.requestVideoFrameCallback(() => reveal());
      else reveal();
      reveal();
      played.push(k);
      clipTag.textContent = "idle 0" + (k + 1) + " · " + tierOf(k);
      if (!ok) simLog.push({ event: "first_clip_load_failed", clip: k, at: Date.now() });
      // If the user already asked something while the first clip was loading, answer now.
      if (pendingReply && !playingReply) {
        const rep = pendingReply;
        pendingReply = null;
        enterReply(rep);
      }
      // Preload only the next clip into the back buffer, then cache the rest one at a time.
      const nk = pickNext();
      vids[1 - front].dataset.next = String(nk);
      // Don't let the back-buffer download compete with the clip that is playing:
      // start it only once the front clip is fully buffered (or ended / timed out).
      whenFullyBuffered(a).then(() => {
        if (!isOpen || playingReply) return;
        const back = vids[1 - front];
        const want = Number(back.dataset.next ?? nk);
        loadInto(back, want).then(() => backgroundCache([cfg.idle_clips[want]]));
      });
    } else {
      const a = vids[front];
      a.classList.add("on");
      await a.play().catch(() => {});
    }
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(watchLoop);
  }

  function chooseReplyForText(text, explicitIdx = null) {
    if (explicitIdx !== null && REPLIES[explicitIdx]) return REPLIES[explicitIdx];
    for (const r of REPLIES) {
      if (r.keywords.some((kw) => text.includes(kw))) return r;
    }
    const r = REPLIES[cycleIdx % REPLIES.length];
    cycleIdx++;
    return r;
  }

  async function queueSimulatedReply(text, explicitIdx = null) {
    if (playingReply || pendingReply) return;
    const reply = chooseReplyForText(text, explicitIdx);
    say("你：「" + text + "」", 2800);
    simLog.push({ event: "queued_reply", id: reply.id, text, at: Date.now() });
    // Preload immediately inside the user click/submit gesture
    loadReplyVideo(reply);
    const a = vids[front];
    const idleRunning = idleStarted && !a.paused && a.readyState >= 2 && a.duration && a.currentTime < a.duration - 0.1;
    if (!idleRunning) {
      // First idle clip hasn't started (slow network) — don't wait forever for a paused clip's tail.
      pendingReply = null;
      await enterReply(reply);
      return;
    }
    pendingReply = reply;
    setStatus("waiting");
  }

  // ---------- Optional Live PixVerse R2 + Agora RTC (?mode=r2) ----------
  let r2 = null, opening = null, pendingReveal = false, hangTimer = null;
  function armHangup() {
    clearTimeout(hangTimer);
    hangTimer = setTimeout(() => endConversation("idle-timeout"), (cfg.idle_timeout_s || 45) * 1000);
  }
  async function api(path, body = {}) {
    const r = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return r.json();
  }
  function encode(obj) { return new TextEncoder().encode(JSON.stringify(obj)); }
  async function sendDS(obj) {
    if (!r2 || !r2.client) return;
    try { await r2.client.sendStreamMessage(encode(obj)); } catch {}
  }
  function flushQueue() {
    if (!r2 || !r2.genStarted) return;
    const q = r2.queue || [];
    r2.queue = [];
    q.forEach((t) => sendDS({ type: "prompt_message", content: t }));
  }
  async function maybeReveal() {
    if (!r2 || pendingReveal || state === "live") return;
    if (!(r2.genStarted && r2.videoReady)) return;
    pendingReveal = true;
    const sess = r2;
    await new Promise((r) => setTimeout(r, 600));
    await nextBoundary(4500);
    pendingReveal = false;
    if (r2 !== sess || sess.closed) return;
    liveEl.classList.add("on");
    setStatus("live");
    endBtn.hidden = false;
    say("");
    armHangup();
  }
  async function openR2() {
    if (r2 && r2.genStarted) return r2;
    if (opening) return opening;
    opening = (async () => {
      setStatus("connecting");
      const s = await api("./api/r2/open");
      if (!s.ok) throw new Error(s.error || "open failed");
      const sess = { db_session_id: s.db_session_id, videoReady: false, audioReady: false, genStarted: false, closed: false };
      r2 = sess;
      const AgoraRTC = window.AgoraRTC;
      if (!AgoraRTC) throw new Error("AgoraRTC SDK 未加载");
      const client = AgoraRTC.createClient({ mode: "live", codec: "h264" });
      sess.client = client;
      await client.setClientRole("host");
      client.on("user-published", async (user, mediaType) => {
        await client.subscribe(user, mediaType);
        if (mediaType === "video") {
          user.videoTrack.play(liveEl, { fit: "cover" });
          sess.videoTrack = user.videoTrack;
          sess.videoReady = true;
          maybeReveal();
        }
        if (mediaType === "audio") { user.audioTrack.play(); sess.audioTrack = user.audioTrack; sess.audioReady = true; }
      });
      client.on("stream-message", (uid, payload) => {
        try {
          const bytes = payload instanceof ArrayBuffer ? new Uint8Array(payload) : payload;
          const msg = JSON.parse(new TextDecoder().decode(bytes));
          if (msg.type === "generation_started") { sess.genStarted = true; flushQueue(); maybeReveal(); }
        } catch {}
      });
      await client.join(s.agora_app_id, s.agora_channel, s.agora_token, Number(s.agora_uid) || s.agora_uid);
      let tries = 0;
      (async () => {
        while (r2 === sess && !sess.genStarted && !sess.closed && tries < 12) {
          tries++;
          await sendDS({ type: "init_message" });
          await new Promise((r) => setTimeout(r, 2500));
        }
        if (r2 === sess && !sess.genStarted && !sess.closed) endConversation("init-timeout");
      })();
      return sess;
    })();
    try { return await opening; } finally { opening = null; }
  }
  async function endConversation(reason) {
    clearTimeout(hangTimer);
    const sess = r2;
    if (!sess) { setStatus("idle"); endBtn.hidden = true; return; }
    sess.closed = true;
    r2 = null;
    if (liveEl.classList.contains("on") && isOpen) await nextBoundary(4500);
    liveEl.classList.remove("on");
    setTimeout(() => { liveEl.innerHTML = ""; }, 450);
    endBtn.hidden = true;
    setStatus("idle");
    try { if (sess.client) await sess.client.leave(); } catch {}
    await api("./api/r2/close", { db_session_id: sess.db_session_id, reason }).catch(() => {});
  }
  window.addEventListener("beforeunload", () => {
    if (!r2) return;
    const body = JSON.stringify({ db_session_id: r2.db_session_id, reason: "unload" });
    try { navigator.sendBeacon("./api/r2/close", new Blob([body], { type: "application/json" })); } catch {}
  });

  async function ask(text, explicitIdx = null) {
    text = (text || "").trim();
    if (!text) return;
    if (!useLiveR2) {
      await queueSimulatedReply(text, explicitIdx);
      return;
    }
    say("你：「" + text + "」", 3500);
    if (r2 && r2.genStarted && state === "live") {
      await sendDS({ type: "prompt_message", content: text });
      api("./api/r2/touch").catch(() => {});
      armHangup();
      return;
    }
    try {
      const sess = await openR2();
      sess.queue = sess.queue || [];
      sess.queue.push(text);
      flushQueue();
      if (state === "live") armHangup();
    } catch (e) {
      setStatus("error");
      say("烛火晃了一下，没能接通。（" + (e.message || e) + "）", 5000);
      setTimeout(() => { if (state === "error") setStatus("idle"); }, 5000);
    }
  }

  // ---------- Web Speech API ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, micOn = false;
  function startMic() {
    if (!SR) { say("当前浏览器不支持语音识别，直接点上方快捷词或打字也可以。", 3500); return; }
    rec = new SR();
    rec.lang = "zh-CN";
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (ev) => {
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        if (ev.results[i].isFinal) {
          const t = ev.results[i][0].transcript.trim();
          if (t) ask(t);
        }
      }
    };
    rec.onend = () => { if (micOn) { try { rec.start(); } catch {} } };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        micOn = false;
        micBtn.setAttribute("aria-pressed", "false");
        say("没有麦克风权限，语音聆听已关闭。", 3000);
      }
    };
    try { rec.start(); micOn = true; micBtn.setAttribute("aria-pressed", "true"); } catch {}
  }
  function stopMic() {
    micOn = false;
    micBtn.setAttribute("aria-pressed", "false");
    try { rec && rec.stop(); } catch {}
  }
  micBtn.addEventListener("click", () => (micOn ? stopMic() : startMic()));

  promptsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-reply-idx]");
    if (!btn || btn.disabled) return;
    const idx = Number(btn.dataset.replyIdx);
    ask(REPLIES[idx].label, idx);
  });

  $("malfoy-bar").addEventListener("submit", (e) => {
    e.preventDefault();
    const t = input.value;
    input.value = "";
    ask(t);
  });
  endBtn.addEventListener("click", () => endConversation("manual"));

  async function open() {
    if (isOpen) return;
    isOpen = true;
    overlay.classList.add("open");
    if (onOpen) onOpen();
    await startIdle();
  }

  async function close() {
    if (!isOpen) return;
    isOpen = false;
    stopMic();
    cancelAnimationFrame(rafId);
    pendingReply = null;
    playingReply = false;
    replyVid.pause();
    replyVid.classList.remove("on");
    vids.forEach((v) => v.pause());
    setStatus("idle");
    say("");
    overlay.classList.remove("open");
    if (r2) endConversation("modal-close");
    if (onClose) onClose();
  }

  closeBtn.addEventListener("click", close);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen) close(); });

  const apiObj = {
    open,
    close,
    ask,
    endConversation,
    get isOpen() { return isOpen; },
    get state() { return state; },
    get played() { return played.slice(); },
    get simLog() { return simLog.slice(); },
    get curClip() { return curClip; },
    get preloaded() { return preloaded; },
    tierOf,
  };
  window.__malfoy = apiObj;
  return apiObj;
}
