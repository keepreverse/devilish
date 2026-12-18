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
  const sound = document.getElementById('sound-btn');
  const panel = document.getElementById('volume-panel');
  const level = document.getElementById('volume-level');
  const elapsed = document.getElementById('current-time');
  const duration = document.getElementById('duration');
  const status = document.getElementById('player-status');
  const connection = navigator.connection;
  const noVideo = new Set();

  let theme = initialTheme;
  let wantsPlay = false;
  let request = 0;
  let source = null;
  const positions = { red: 0, blue: 0 };
  let resumeAt = null;
  let scrub = null;

  try {
    const saved = JSON.parse(localStorage.getItem('mediaState'));
    for (const key of Object.keys(positions)) {
      const time = saved?.[key] ?? (saved?.theme === key ? saved.time : 0);
      if (Number.isFinite(time) && time >= 0) positions[key] = time;
    }
  } catch {
    // Storage is optional when opening the page locally or privately.
  }

  const touch = matchMedia('(pointer: coarse), (hover: none)');
  function syncVolumeControl() {
    let available = !touch.matches;
    if (available) {
      try {
        media.volume = volume.valueAsNumber;
        available = media.volume === volume.valueAsNumber;
      } catch {
        available = false;
      }
    }
    if (!available) closeVolume();
    sound.hidden = !available;
    controls.classList.toggle('no-volume', !available);
  }

  syncVolumeControl();
  touch.addEventListener('change', syncVolumeControl);

  function useVideo(key = theme) {
    return !motion.matches && !connection?.saveData &&
      !noVideo.has(key) && tracks[key].canPlayType('video/mp4') !== '';
  }

  function mediaPath(key, video) {
    const filename = key === 'blue' ? 'db' : 'hp';
    return 'assets/music/' + filename + (video ? '.mp4' : '.mp3');
  }

  // Let the browser fetch headers and a preview without requesting full playback.
  function prime(key) {
    const track = tracks[key];
    if (track.hasAttribute('src') || document.hidden || !useVideo(key) ||
        ['slow-2g', '2g'].includes(connection?.effectiveType)) return;
    track.preload = 'metadata';
    track.src = mediaPath(key, true);
  }

  // Give the page's fonts and images priority over the first video request.
  window.addEventListener('load', () => prime(theme), { once: true });

  function clock(time) {
    const seconds = Math.floor(time);
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  }

  function updateTimeline() {
    const length = source && Number.isFinite(media.duration) ? media.duration : 0;
    const time = scrub ?? resumeAt ?? (source ? media.currentTime : positions[theme]);
    seek.disabled = !length;
    seek.value = length ? String(time / length * 100) : '0';
    seek.style.setProperty('--fill', seek.value + '%');
    seek.setAttribute('aria-valuetext', clock(time) + ' of ' + clock(length));
    elapsed.textContent = clock(time);
    duration.textContent = clock(length);
  }

  function save() {
    if (source) positions[theme] = resumeAt ?? media.currentTime;
    try {
      localStorage.setItem('mediaState', JSON.stringify(positions));
    } catch {}
  }

  function updateButton() {
    play.classList.toggle('pause-icon', wantsPlay);
    play.setAttribute('aria-label', wantsPlay ? 'Pause soundtrack' : 'Play soundtrack');
  }

  function updateBackdrop() {
    if (!source?.video || motion.matches) {
      media.classList.remove('visible');
    } else if (resumeAt === null && !media.seeking &&
        media.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      media.classList.add('visible');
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
      prepare();
    } else {
      wantsPlay = false;
      unload();
      updateButton();
      status.textContent = 'Soundtrack unavailable. Press play to retry.';
    }
  }

  function prepare() {
    status.textContent = '';

    if (!source) {
      source = { video: useVideo() };
      resumeAt = positions[theme];
      media.preload = 'auto';
      const path = mediaPath(theme, source.video);
      if (media.getAttribute('src') !== path || media.error) {
        media.src = path;
      } else if (media.readyState >= HTMLMediaElement.HAVE_METADATA) {
        restorePosition();
      }
    }

    updateTimeline();
    updateBackdrop();
    updateButton();
    if (!wantsPlay) return;
    const currentRequest = ++request;
    media.play().catch(error => {
      if (currentRequest !== request) return;

      if (error.name === 'NotSupportedError' || media.error) {
        fail();
      } else {
        wantsPlay = false;
        updateButton();
        status.textContent = 'Playback could not start. Press play to retry.';
      }
    });
  }

  function start() {
    wantsPlay = true;
    prepare();
  }

  function pause() {
    request++;
    wantsPlay = false;
    media.pause();
    updateBackdrop();
    save();
    updateButton();
  }

  function reload() {
    if (!source) return;
    save();
    unload();
    prepare();
  }

  function setTheme(next) {
    save();
    request++;
    const outgoing = media;
    outgoing.pause();
    outgoing.preload = 'metadata';
    outgoing.classList.remove('visible');
    outgoing.removeAttribute('id');
    outgoing.classList.add('standby');
    theme = next;
    media = tracks[theme];
    media.id = 'background-video';
    media.classList.remove('standby');
    media.muted = outgoing.muted;
    if (!sound.hidden) media.volume = volume.valueAsNumber;
    source = null;
    resumeAt = scrub = null;
    status.textContent = '';
    if (prompt.hidden) {
      prepare();
    } else {
      prime(theme);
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
    if (resumeAt !== null && Math.abs(media.currentTime - resumeAt) > 0.04 && Number.isFinite(media.duration)) {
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
  onMedia('seeked', updateBackdrop);
  onMedia('playing', () => {
    updateBackdrop();
    prime(theme === 'blue' ? 'red' : 'blue');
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

  function showVolume(open) {
    panel.hidden = !open;
    seek.parentElement.hidden = open;
    sound.setAttribute('aria-expanded', String(open));
    sound.setAttribute('aria-label', open ? 'Show playback position' : 'Volume');
  }

  function updateVolume() {
    if (sound.hidden) return;
    volume.value = media.volume;
    const percent = Math.round(volume.valueAsNumber / Number(volume.max) * 100) + '%';
    volume.style.setProperty('--fill', percent);
    volume.setAttribute('aria-valuetext', percent);
    level.textContent = percent;
    sound.classList.toggle('muted', media.muted || !media.volume);
  }

  sound.addEventListener('click', () => {
    showVolume(panel.hidden);
    if (!panel.hidden) volume.focus({ preventScroll: true });
  });

  function closeVolume() {
    if (!panel.hidden) showVolume(false);
  }
  for (const event of ['pointerdown', 'focusin']) {
    document.addEventListener(event, ({ target }) => {
      if (!panel.hidden && !sound.contains(target) && !panel.contains(target)) closeVolume();
    });
  }
  controls.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) {
      closeVolume();
      sound.focus();
    }
  });
  volume.addEventListener('input', () => {
    media.volume = volume.valueAsNumber;
    updateVolume();
  });
  onMedia('volumechange', updateVolume);
  updateVolume();
  window.addEventListener('pagehide', save);

  function updatePreference() {
    if (source && source.video !== useVideo()) reload();
  }

  motion.addEventListener('change', updatePreference);
  connection?.addEventListener?.('change', updatePreference);
  return { setTheme };
}
