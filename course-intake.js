(() => {
  'use strict';
  // Add only supplied, captioned assets after review; never invent a demo.
  // Example: 'iot-esp32': { video: 'media/course-demos/iot-esp32.mp4', captions: 'media/course-demos/iot-esp32.vtt', captionsLanguage: 'en', captionsLabel: 'English' },
  const videos = Object.freeze({
    'embedded-systems': {
      video: "media/course-demos/embedded-systems.mp4",
      captions: "media/course-demos/embedded-systems.vtt",
      captionsLanguage: "en",
      captionsLabel: "English subtitles",
      captionsDefault: true,
      trackKind: "subtitles",
      orientation: "portrait",
      preload: "metadata",
      title: "Why did the Arduino count a press nobody made?",
      description: "See how a floating input can cause a false press and how a pull-down keeps the input low when the button is released. Use this as a concept demo, not a wiring guide.",
    },
    'iot-esp32': {
      video: 'media/course-demos/iot-esp32.mp4',
      captions: 'media/course-demos/iot-esp32.vtt',
      captionsLanguage: 'en',
      captionsLabel: 'English subtitles',
      captionsDefault: true,
      trackKind: 'subtitles',
      orientation: 'portrait',
      preload: 'metadata',
      title: 'Wi-Fi dropped. Did the sensor stop?',
      description: 'Watch the dashboard stop getting updates while USB serial logs continue. The example shows how to tell a network problem from a sensor problem.',
    },
    'advanced-embedded': {
      video: "media/course-demos/advanced-embedded.mp4",
      captions: "media/course-demos/advanced-embedded.vtt",
      captionsLanguage: "en",
      captionsLabel: "English subtitles",
      captionsDefault: true,
      trackKind: "subtitles",
      orientation: "portrait",
      preload: "metadata",
      title: "Why did the STM32 miss a quick tap?",
      description: "Compare a blocking delay with non-blocking timing: the firmware can keep checking the button while the LED blinks.",
    },
  });
  const assets = /^media\/course-demos\/[a-z0-9-]+\.(mp4|vtt)$/;
  const additionalVideos = Object.freeze({
    "pcb-design": {
      video: "media/course-demos/pcb-design.mp4",
      captions: "media/course-demos/pcb-design.vtt",
      captionsLanguage: "en",
      captionsLabel: "English subtitles",
      captionsDefault: true,
      trackKind: "subtitles",
      orientation: "portrait",
      preload: "metadata",
      title: "The connector fits. Is pin 1 right?",
      description: "Physical fit does not prove the pin mapping. Compare the connector datasheet’s pin 1 with pad 1 in the PCB footprint before fabrication. The illustrated pin labels are not a wiring reference.",
    },
  });
  document.querySelectorAll('[data-course-video]').forEach((slot) => {
    const courseId = slot.dataset.courseVideo;
    const record = Object.hasOwn(videos, courseId) ? videos[courseId] :
      Object.hasOwn(additionalVideos, courseId) ? additionalVideos[courseId] : null;
    if (!record || !assets.test(record.video) || !record.video.endsWith('.mp4') ||
        !assets.test(record.captions) || !record.captions.endsWith('.vtt')) return;
    const layout = document.createElement('div');
    layout.className = 'course-video-layout';
    if (record.orientation === 'portrait') layout.dataset.orientation = 'portrait';
    const video = document.createElement('video');
    video.controls = true;
    video.playsInline = true;
    video.preload = record.preload === 'metadata' ? 'metadata' : 'none';
    const title = slot.closest('article').querySelector('h3').textContent;
    video.setAttribute('aria-label', record.title || title + ' learning preview');
    const source = document.createElement('source');
    source.src = record.video;
    source.type = 'video/mp4';
    const captions = document.createElement('track');
    captions.kind = record.trackKind || 'captions';
    captions.default = record.captionsDefault === true;
    captions.src = record.captions;
    captions.srclang = record.captionsLanguage || 'en';
    captions.label = record.captionsLabel || 'English';
    const copy = document.createElement('div');
    copy.className = 'course-video-copy';
    const heading = document.createElement('strong');
    heading.className = 'course-video-title';
    heading.textContent = record.title || title + ' learning preview';
    const note = document.createElement('p');
    note.className = 'course-video-note';
    note.textContent = (record.description ? record.description + ' ' : '') +
      'AI-generated lab illustration, not recorded experiment footage.';
    source.addEventListener('error', () => { slot.hidden = true; });
    video.append(source, captions);
    copy.append(heading, note);
    layout.append(video, copy);
    slot.append(layout);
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
