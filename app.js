(() => {
  const fileInput = document.querySelector("#file-input");
  const openButton = document.querySelector("#open-button");
  const dropTarget = document.querySelector("#drop-target");
  const stage = document.querySelector("#stage");
  const emptyState = document.querySelector("#empty-state");
  const mount = document.querySelector("#ruffle-mount");
  const stageMessage = document.querySelector("#stage-message");
  const playButton = document.querySelector("#play-button");
  const restartButton = document.querySelector("#restart-button");
  const muteButton = document.querySelector("#mute-button");
  const volumeSlider = document.querySelector("#volume-slider");
  const fullscreenButton = document.querySelector("#fullscreen-button");
  const fileTitle = document.querySelector("#file-title");
  const playingIndicator = document.querySelector("#playing-indicator");
  const stageSize = document.querySelector("#stage-size");
  const factFormat = document.querySelector("#fact-format");
  const factRate = document.querySelector("#fact-rate");
  const factFrames = document.querySelector("#fact-frames");

  let player = null;
  let loadedFile = null;
  let previousVolume = 0.7;
  let isLoading = false;

  function showMessage(message) {
    stageMessage.textContent = message;
    stageMessage.classList.add("is-visible");
  }

  function clearMessage() {
    stageMessage.textContent = "";
    stageMessage.classList.remove("is-visible");
  }

  function setLoaded(loaded) {
    [playButton, restartButton, muteButton, volumeSlider, fullscreenButton].forEach((control) => {
      control.disabled = !loaded;
    });
  }

  function updatePlaybackState() {
    const playing = Boolean(player && !player.ruffle().suspended);
    playButton.classList.toggle("is-playing", playing);
    playButton.setAttribute("aria-label", playing ? "Pause" : "Play");
    playButton.title = playing ? "Pause (Space)" : "Play (Space)";
    playingIndicator.classList.toggle("is-playing", playing);
  }

  function updateVolume(value) {
    if (!player) return;
    const volume = Number(value);
    player.ruffle().volume = volume;
    volumeSlider.value = String(volume);
    const muted = volume === 0;
    muteButton.classList.toggle("is-muted", muted);
    muteButton.setAttribute("aria-label", muted ? "Unmute" : "Mute");
    muteButton.title = muted ? "Unmute (M)" : "Mute (M)";
    muteButton.querySelector(".volume-on-icon").style.display = muted ? "none" : "block";
    muteButton.querySelector(".volume-off-icon").style.display = muted ? "block" : "none";
    if (!muted) previousVolume = volume;
  }

  function updateMetadata() {
    const metadata = player?.ruffle().metadata;
    if (!metadata) return;
    stageSize.textContent = `${metadata.width} × ${metadata.height}`;
    factFormat.textContent = `SWF ${metadata.swfVersion}`;
    factRate.textContent = `${Number(metadata.frameRate).toFixed(2)} FPS`;
    factFrames.textContent = Number(metadata.numFrames).toLocaleString();
  }

  async function getPlayer() {
    if (player) return player;
    if (!window.RufflePlayer?.newest) {
      throw new Error("The Ruffle player could not be loaded. Check your connection and try again.");
    }

    const ruffle = window.RufflePlayer.newest();
    player = ruffle.createPlayer();
    player.setAttribute("aria-label", "SWF animation");
    player.style.width = "100%";
    player.style.height = "100%";
    mount.append(player);
    player.addEventListener("loadedmetadata", updateMetadata);
    player.addEventListener("loadeddata", updateMetadata);
    return player;
  }

  async function loadFile(file) {
    if (!file || isLoading) return;
    if (!file.name.toLowerCase().endsWith(".swf")) {
      showMessage("That file doesn’t look like an SWF. Choose a .swf file to play.");
      return;
    }

    isLoading = true;
    clearMessage();
    openButton.disabled = true;
    fileTitle.textContent = `Loading ${file.name}…`;

    try {
      const currentPlayer = await getPlayer();
      const data = await file.arrayBuffer();
      await currentPlayer.ruffle().load({ data, swfFileName: file.name });
      loadedFile = file;
      fileTitle.textContent = file.name;
      emptyState.hidden = true;
      mount.classList.add("is-visible");
      setLoaded(true);
      updateMetadata();
      updateVolume(Number(volumeSlider.value));
      updatePlaybackState();
    } catch (error) {
      fileTitle.textContent = loadedFile?.name ?? "Nothing loaded yet";
      showMessage(`Could not load this SWF: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      isLoading = false;
      openButton.disabled = false;
      fileInput.value = "";
    }
  }

  function togglePlayback() {
    if (!player) return;
    const api = player.ruffle();
    if (api.suspended) api.resume();
    else api.suspend();
    updatePlaybackState();
  }

  function toggleMute() {
    if (!player) return;
    updateVolume(Number(volumeSlider.value) === 0 ? previousVolume || 0.7 : 0);
  }

  function toggleFullscreen() {
    if (!player) return;
    const api = player.ruffle();
    if (api.isFullscreen) api.exitFullscreen();
    else if (api.fullscreenEnabled) api.requestFullscreen();
  }

  openButton.addEventListener("click", () => fileInput.click());
  dropTarget.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", (event) => loadFile(event.target.files?.[0]));
  playButton.addEventListener("click", togglePlayback);
  restartButton.addEventListener("click", async () => {
    if (!player) return;
    try {
      await player.ruffle().reload();
      player.ruffle().resume();
      updatePlaybackState();
    } catch (error) {
      showMessage(`Could not restart this SWF: ${error instanceof Error ? error.message : String(error)}`);
    }
  });
  muteButton.addEventListener("click", toggleMute);
  volumeSlider.addEventListener("input", (event) => updateVolume(event.target.value));
  fullscreenButton.addEventListener("click", toggleFullscreen);

  ["dragenter", "dragover"].forEach((eventName) => {
    stage.addEventListener(eventName, (event) => {
      event.preventDefault();
      stage.classList.add("is-dragging");
    });
  });
  ["dragleave", "drop"].forEach((eventName) => {
    stage.addEventListener(eventName, (event) => {
      event.preventDefault();
      stage.classList.remove("is-dragging");
    });
  });
  stage.addEventListener("drop", (event) => loadFile(event.dataTransfer?.files?.[0]));

  document.addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(target.tagName))) return;
    if (event.code === "Space" && player) {
      event.preventDefault();
      togglePlayback();
    } else if (event.key.toLowerCase() === "m" && player) {
      toggleMute();
    } else if (event.key.toLowerCase() === "f" && player) {
      toggleFullscreen();
    } else if (event.key.toLowerCase() === "r" && player) {
      restartButton.click();
    }
  });
  document.addEventListener("fullscreenchange", () => {
    fullscreenButton.setAttribute("aria-label", player?.ruffle().isFullscreen ? "Exit fullscreen" : "Fullscreen");
  });
})();
