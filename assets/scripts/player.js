function setupPlayer(initialTheme, motion) {
  let media = document.getElementById('background-video');
  const standby = media.cloneNode(false);
  standby.removeAttribute('id');
  standby.className = 'standby';
  media.after(standby);
  const tracks = initialTheme === 'blue'
    ? { blue: media, red: standby }
    : { red: media, blue: standby };
  const prompt = document.getElementById('music-prompt');
  const controls = document.getElementById('music-controls');
  const play = document.getElementById('play-pause-btn');
  const volume = document.getElementById('volume-slider');
  const seek = document.getElementById('progress-slider');
  const elapsed = document.getElementById('current-time');
  const duration = document.getElementById('duration');
  const status = document.getElementById('player-status');
  const connection = navigator.connection;
  const noVideo = new Set();

  let theme = initialTheme;
  let wantsPlay = false;
  let request = 0;
  let source = null;
  let position = 0;
  let resumeAt = null;
  let scrub = null;

  try {
    const saved = JSON.parse(localStorage.getItem('mediaState'));
    if (Number.isFinite(saved?.time) && saved.time >= 0) position = saved.time;
  } catch {
    // Storage is optional when opening the page locally or privately.
  }

  try { media.volume = volume.valueAsNumber; } catch {}
  if (media.volume !== volume.valueAsNumber) volume.hidden = true;

  function useVideo() {
    return !motion.matches && !connection?.saveData &&
      !noVideo.has(theme) && media.canPlayType('video/mp4') !== '';
  }

  function clock(time) {
    const seconds = Math.floor(time);
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  }

  function updateTimeline() {
    const length = source && Number.isFinite(media.duration) ? media.duration : 0;
    const time = scrub ?? resumeAt ?? (source ? media.currentTime : position);
    seek.disabled = !length;
    seek.value = length ? String(time / length * 100) : '0';
    seek.setAttribute('aria-valuetext', clock(time) + ' of ' + clock(length));
    elapsed.textContent = clock(time);
    duration.textContent = clock(length);
  }

  function save() {
    position = resumeAt ?? (source ? media.currentTime : position);
    try {
      localStorage.setItem('mediaState', JSON.stringify({ theme, time: position }));
    } catch {}
  }

  function updateButton() {
    play.classList.toggle('pause-icon', wantsPlay);
    play.setAttribute('aria-label', wantsPlay ? 'Pause soundtrack' : 'Play soundtrack');
  }

  function updateBackdrop() {
    media.classList.toggle('visible', Boolean(source?.video && !motion.matches &&
      media.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA));
  }

  // Pause the outgoing decoder, retaining its last frame until playback starts.
  function releaseFrame() {
    for (const track of Object.values(tracks)) {
      if (track !== media) track.classList.remove('visible');
    }
  }

  function unload() {
    request++;
    source = null;
    resumeAt = scrub = null;
    media.pause();
    if (!wantsPlay) {
      media.removeAttribute('src');
      media.load();
    }
    updateBackdrop();
    updateTimeline();
  }

  function fail() {
    save();

    if (source?.video) {
      noVideo.add(theme);
      unload();
      if (wantsPlay) start();
    } else {
      wantsPlay = false;
      unload();
      updateButton();
      releaseFrame();
      status.textContent = 'Soundtrack unavailable. Press play to retry.';
    }
  }

  function start() {
    wantsPlay = true;
    status.textContent = '';

    if (!source) {
      source = { video: useVideo() };
      resumeAt = position;
      const filename = theme === 'blue' ? 'db' : 'hp';
      const path = 'assets/music/' + filename + (source.video ? '.mp4' : '.mp3');
      if (media.getAttribute('src') !== path || media.error) {
        media.src = path;
      } else if (media.readyState >= HTMLMediaElement.HAVE_METADATA) {
        restorePosition();
      }
    }

    const currentRequest = ++request;
    updateButton();
    media.play().catch(error => {
      if (currentRequest !== request) return;

      if (error.name === 'NotSupportedError' || media.error) {
        fail();
      } else {
        wantsPlay = false;
        updateButton();
        releaseFrame();
        status.textContent = 'Playback could not start. Press play to retry.';
      }
    });
  }

  function pause() {
    request++;
    wantsPlay = false;
    media.pause();
    releaseFrame();
    save();
    updateButton();
  }

  function reload() {
    if (!source) return;
    save();
    unload();
    if (wantsPlay) start();
    else releaseFrame();
  }

  function setTheme(next) {
    save();
    request++;
    const outgoing = media;
    outgoing.pause();
    outgoing.removeAttribute('id');
    outgoing.classList.add('standby');
    theme = next;
    media = tracks[theme];
    media.id = 'background-video';
    media.classList.remove('standby');
    if (!volume.hidden) media.volume = volume.valueAsNumber;
    source = null;
    resumeAt = scrub = null;
    status.textContent = '';
    if (wantsPlay) {
      start();
    } else {
      releaseFrame();
      updateBackdrop();
      updateTimeline();
    }
  }

  prompt.addEventListener('click', () => {
    prompt.hidden = true;
    controls.inert = false;
    controls.classList.add('visible');
    play.focus({ preventScroll: true });
    start();
  });

  play.addEventListener('click', () => {
    if (wantsPlay) pause();
    else start();
  });

  function restorePosition() {
    if (!source) return;
    if (resumeAt !== null && Number.isFinite(media.duration)) {
      media.currentTime = Math.min(resumeAt, Math.max(0, media.duration - 0.1));
    }
    resumeAt = null;
    updateTimeline();
  }

  function onMedia(event, handler) {
    for (const track of Object.values(tracks)) {
      track.addEventListener(event, () => {
        if (track === media && source) handler();
      });
    }
  }

  onMedia('loadedmetadata', restorePosition);
  onMedia('timeupdate', updateTimeline);
  onMedia('durationchange', updateTimeline);
  onMedia('loadeddata', updateBackdrop);
  onMedia('playing', () => {
    updateBackdrop();
    releaseFrame();
  });
  onMedia('pause', () => {
    if (media.paused) {
      wantsPlay = false;
      updateButton();
    }
  });
  onMedia('error', () => {
    if (media.error) fail();
  });

  seek.addEventListener('input', () => {
    scrub = (seek.valueAsNumber / 100) * media.duration;
    updateTimeline();
  });
  seek.addEventListener('change', () => {
    if (scrub === null || seek.disabled) return;
    media.currentTime = scrub;
    scrub = null;
    updateTimeline();
  });
  for (const event of ['pointercancel', 'blur']) {
    seek.addEventListener(event, () => {
      scrub = null;
      updateTimeline();
    });
  }

  volume.addEventListener('input', () => { media.volume = volume.valueAsNumber; });
  onMedia('volumechange', () => { volume.value = media.volume; });
  window.addEventListener('pagehide', save);

  function updatePreference() {
    if (motion.matches) releaseFrame();
    if (source && source.video !== useVideo()) reload();
  }

  motion.addEventListener('change', updatePreference);
  connection?.addEventListener?.('change', updatePreference);
  return { setTheme };
}
