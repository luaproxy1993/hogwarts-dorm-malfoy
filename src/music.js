import t1 from "./assets/music/study-and-relax.mp3";
import t2 from "./assets/music/dream-culture.mp3";
import t3 from "./assets/music/chill-wave.mp3";
import t4 from "./assets/music/past-sadness.mp3";
import t5 from "./assets/music/wallpaper.mp3";

const TRACKS = [
  { title: "Study & Relax · Lofi", src: t1 },
  { title: "Dream Culture · Lofi", src: t2 },
  { title: "Chill Wave · Lofi", src: t3 },
  { title: "Past Sadness · Lofi", src: t4 },
  { title: "Wallpaper · Lofi", src: t5 },
];

export function mountLofiPlayer(parent = document.body) {
  const bar = document.createElement("aside");
  bar.id = "lofi-bar";
  bar.setAttribute("aria-label", "宿舍背景音乐");
  bar.innerHTML = `
    <button type="button" data-act="play" title="播放/暂停">▶</button>
    <button type="button" data-act="next" title="下一曲">⏭</button>
    <span class="lofi-title"></span>
  `;
  parent.appendChild(bar);

  const playBtn = bar.querySelector('[data-act="play"]');
  const nextBtn = bar.querySelector('[data-act="next"]');
  const titleEl = bar.querySelector(".lofi-title");

  const audio = new Audio();
  audio.volume = 0.42;
  let idx = 0;
  let playing = false;

  function load(i) {
    idx = (i + TRACKS.length) % TRACKS.length;
    audio.src = TRACKS[idx].src;
    titleEl.textContent = TRACKS[idx].title;
  }
  load(0);

  playBtn.addEventListener("click", async () => {
    if (!playing) {
      try {
        await audio.play();
        playing = true;
        playBtn.textContent = "⏸";
      } catch {}
    } else {
      audio.pause();
      playing = false;
      playBtn.textContent = "▶";
    }
  });

  nextBtn.addEventListener("click", async () => {
    load(idx + 1);
    if (playing) {
      try { await audio.play(); } catch {}
    }
  });

  audio.addEventListener("ended", () => {
    load(idx + 1);
    audio.play().catch(() => {});
  });
}
