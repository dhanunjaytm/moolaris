(() => {
  'use strict';
  // Add only supplied, captioned assets after review; never invent a demo.
  // Example: 'iot-esp32': { video: 'media/course-demos/iot-esp32.mp4', captions: 'media/course-demos/iot-esp32.vtt', captionsLanguage: 'en', captionsLabel: 'English' },
  const videos = Object.freeze({});
  const assets = /^media\/course-demos\/[a-z0-9-]+\.(mp4|vtt)$/;
  document.querySelectorAll('[data-course-video]').forEach((slot) => {
    const record = Object.hasOwn(videos, slot.dataset.courseVideo) ? videos[slot.dataset.courseVideo] : null;
    if (!record || !assets.test(record.video) || !record.video.endsWith('.mp4') ||
        !assets.test(record.captions) || !record.captions.endsWith('.vtt')) return;
    const video = document.createElement('video');
    video.controls = true;
    video.playsInline = true;
    video.preload = 'none';
    const title = slot.closest('article').querySelector('h3').textContent;
    video.setAttribute('aria-label', title + ' learning preview');
    const source = document.createElement('source');
    source.src = record.video;
    source.type = 'video/mp4';
    const captions = document.createElement('track');
    captions.kind = 'captions';
    captions.src = record.captions;
    captions.srclang = record.captionsLanguage || 'en';
    captions.label = record.captionsLabel || 'English';
    const note = document.createElement('p');
    note.className = 'course-video-note';
    note.textContent = 'AI-generated learning preview. This is an illustration, not footage of a MOOLARIS lab or a recorded experiment.';
    source.addEventListener('error', () => { slot.hidden = true; });
    video.append(source, captions);
    slot.append(video, note);
    slot.hidden = false;
  });
  const form = document.getElementById('course-interest-form');
  const select = document.getElementById('interest-course');
  const status = document.getElementById('course-interest-status');
  const fallback = document.getElementById('course-interest-fallback');
  const whatsapp = document.getElementById('course-interest-whatsapp');
  const endpoint = new URL(form.getAttribute('action'), document.baseURI);
  const setWhatsAppCourse = () => {
    const label = select.selectedOptions[0]?.textContent;
    whatsapp.href = select.value ? 'https://wa.me/918524803018?text=' +
      encodeURIComponent('Hi MOOLARIS, I’d like to register my interest in ' + label + '.') :
      'https://wa.me/918524803018';
  };
  document.querySelectorAll('[data-interest-course]').forEach((link) => {
    link.addEventListener('click', () => {
      select.value = link.dataset.interestCourse;
      status.textContent = '';
      setWhatsAppCourse();
      // Preserve the link’s anchor behaviour and move keyboard focus to the section.
      requestAnimationFrame(() => document.getElementById('course-interest-heading').focus({ preventScroll: true }));
    });
  });
  select.addEventListener('change', setWhatsAppCourse);
  const request = async (options = {}) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(endpoint, { ...options, cache: 'no-store', credentials: 'same-origin', signal: controller.signal });
      const type = response.headers.get('content-type') || '';
      if (!type.includes('application/json')) throw new Error('Invalid response');
      return { response, data: await response.json() };
    } finally { clearTimeout(timer); }
  };
  request().then(({ response, data }) => {
    if (response.ok && data.available === true) {
      form.hidden = false;
      fallback.hidden = true;
    }
  }).catch(() => { /* The visible fallback remains available. */ });

  const button = form.querySelector('button[type=submit]');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (form.hidden || button.disabled || !form.reportValidity()) return;
    button.disabled = true;
    status.textContent = 'Sending your course enquiry…';
    try {
      const { response, data } = await request({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      if (!response.ok || data.accepted !== true || typeof data.reference !== 'string' ||
          !/^[a-f0-9]{12}$/.test(data.reference)) throw new Error('Unconfirmed enquiry');
      const course = select.value;
      form.reset();
      select.value = course;
      setWhatsAppCourse();
      fallback.hidden = true;
      status.textContent = 'Your enquiry was received. Reference: ' + data.reference + '. This does not reserve a seat.';
    } catch {
      status.textContent = 'I couldn’t confirm receipt. Try again or use WhatsApp below.';
      fallback.hidden = false;
    } finally { button.disabled = false; }
  });
})();
