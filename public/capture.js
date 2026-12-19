'use strict';
// Local preview only. Only the user's explicit still selection goes to onPhoto.
window.setupCapture = function setupCapture({photoButton, screenButton, fileInput, onPhoto, notify, translate:t=en=>en}) {
  const media = navigator.mediaDevices;
  const canPreview = window.isSecureContext && window.HTMLDialogElement?.prototype.showModal &&
    'srcObject' in HTMLVideoElement.prototype && HTMLCanvasElement.prototype.toBlob;
  const mobile = navigator.userAgentData?.mobile || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const nativePhoto = () => fileInput.click();
  photoButton.onclick = canPreview && !mobile && media?.getUserMedia ? () => openPreview(false) : nativePhoto;
  if (screenButton) {
    screenButton.hidden = !canPreview || !media?.getDisplayMedia;
    if (!screenButton.hidden) screenButton.onclick = () => openPreview(true);
  }

  let active = false;
  async function openPreview(screen) {
    if (active) return;
    active = true;
    const dialog = document.createElement('dialog');
    dialog.id = 'capturePreview';
    dialog.setAttribute('aria-labelledby', 'captureTitle');
    dialog.setAttribute('aria-describedby', 'captureHint');
    dialog.innerHTML = `
      <h2 id="captureTitle"></h2>
      <video muted playsinline disablepictureinpicture disableremoteplayback></video>
      <p id="captureHint"></p>
      <div class="tools">
        <button type="button" class="outline" autofocus></button>
        <button type="button" class="primary" disabled></button>
      </div>`;
    dialog.querySelector('h2').textContent=screen?t('Screen preview','स्क्रीन का दृश्य'):t('Camera preview','कैमरे का दृश्य');
    dialog.querySelector('p').textContent=(screen?t('Check for private details. ','निजी जानकारी छिपा लें। ','Private details chhupa lein. '):'')+
      t('Only one frame is selected. Nothing is sent until you ask.','केवल एक तस्वीर चुनी जाएगी। सवाल पूछने तक कुछ नहीं भेजा जाएगा।','Sirf ek photo lenge. Sawaal poochhne tak kuch nahi bhejenge.');
    dialog.querySelector('.outline').textContent=t('Cancel','रद्द करें');
    const video = dialog.querySelector('video');
    const confirm = dialog.querySelector('.primary');
    confirm.textContent=screen?t('Use this frame','यह तस्वीर चुनें','Ye frame chuno'):t('Take photo','फ़ोटो लें','Photo lo');
    let stream, closed = false, saving = false;
    const stop = source => source?.getTracks().forEach(track => track.stop());
    function release() {
      stop(stream);
      stream = null;
      video.srcObject = null;
    }
    function close() {
      if (closed) return;
      closed = true;
      active = false;
      clearTimeout(timer);
      window.removeEventListener('pagehide', close);
      release();
      if (dialog.open) dialog.close();
      dialog.remove();
    }
    const timer = setTimeout(close, 90_000);
    window.addEventListener('pagehide', close);
    dialog.oncancel = dialog.onclose = close;
    dialog.querySelector('.outline').onclick = close;
    document.body.append(dialog);

    confirm.onclick = async () => {
      if (closed || saving || confirm.disabled || !stream?.active || video.readyState < 2) return;
      saving = true;
      confirm.disabled = true;
      const canvas = document.createElement('canvas');
      try {
        const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
        canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
        canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
        canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
        release(); // Cut the feed before encoding the single frame.
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        if (closed) return;
        if (!blob) throw Error();
        const file = new File([blob], screen ? 'screen.png' : 'photo.png', {type: blob.type});
        close();
        await onPhoto(file);
      } catch {
        close();
        notify(t('Could not capture this frame. Try uploading a picture.','तस्वीर नहीं ले पाए। कोई फ़ोटो चुनें।','Photo nahi le paaye. Koi photo chuno.'));
      } finally {
        canvas.width = canvas.height = 0;
      }
    };

    try {
      dialog.showModal();
      const source = await (screen
        ? media.getDisplayMedia({audio: false, video: {displaySurface: 'window'}, selfBrowserSurface: 'exclude'})
        : media.getUserMedia({audio: false, video: {facingMode: {ideal:'environment'}, width: {ideal:1280}}}));
      if (closed) return stop(source); // Permission arrived after Cancel or pagehide.
      stream = source;
      const track = stream.getVideoTracks()[0];
      if (!track || track.readyState === 'ended') throw Error();
      track.onended = close;
      video.muted = true;
      video.srcObject = source;
      await video.play();
      if (!closed && stream?.active && video.videoWidth && video.videoHeight) confirm.disabled = false;
    } catch {
      if (closed) return;
      close();
      if (!screen) photoButton.onclick = nativePhoto;
      notify(screen ? t('Screen selection stopped. No picture was added.','स्क्रीन साझा करना बंद हुआ। कोई तस्वीर नहीं जोड़ी गई।','Screen sharing band ho gayi. Photo nahi li.') :
        t('Camera unavailable. Choose Take photo again to use the file picker.','कैमरा उपलब्ध नहीं है। फ़ोटो चुनें।','Camera nahi mila. Photo chuno.'));
    }
  }
};
