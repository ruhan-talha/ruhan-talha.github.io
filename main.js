(function () {
  'use strict';

  // 0. Intro Animation Overlay (instant dismiss on click, scroll, touch, key, or video end)
  const introOverlay = document.getElementById('intro-overlay');
  const introVideo = document.getElementById('intro-video');

  if (introOverlay) {
    const prefersReducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      introOverlay.classList.add('is-gone');
    } else {
      let dismissed = false;
      document.body.classList.add('intro-locked');
      const safetyTimer = window.setTimeout(function () {
        dismissIntro();
      }, 6500);

      const onDismissKey = function (event) {
        if (
          event.key === 'Escape' ||
          event.key === 'Enter' ||
          event.key === ' ' ||
          event.key === 'ArrowDown'
        ) {
          event.preventDefault();
          dismissIntro();
        }
      };

      const dismissIntro = function () {
        if (dismissed) return;
        dismissed = true;
        window.clearTimeout(safetyTimer);

        window.removeEventListener('wheel', dismissIntro);
        window.removeEventListener('scroll', dismissIntro);
        window.removeEventListener('keydown', onDismissKey);
        introOverlay.removeEventListener('click', dismissIntro);
        introOverlay.removeEventListener('touchstart', dismissIntro);
        introOverlay.removeEventListener('touchmove', dismissIntro);

        if (introVideo && typeof introVideo.pause === 'function') {
          introVideo.pause();
        }

        document.body.classList.remove('intro-locked');
        introOverlay.classList.add('is-dismissing');
        window.setTimeout(function () {
          introOverlay.classList.add('is-gone');
        }, 680);
      };

      introOverlay.addEventListener('click', dismissIntro);
      introOverlay.addEventListener('touchstart', dismissIntro, { passive: true });
      introOverlay.addEventListener('touchmove', dismissIntro, { passive: true });
      window.addEventListener('wheel', dismissIntro, { passive: true });
      window.addEventListener('scroll', dismissIntro, { passive: true });
      window.addEventListener('keydown', onDismissKey);

      if (introVideo) {
        introVideo.addEventListener('ended', dismissIntro);
        introVideo.addEventListener('error', dismissIntro);
        const playPromise = introVideo.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(function () {
            dismissIntro();
          });
        }
      }
    }
  }

  // 1. Mobile Navigation Drawer
  const menuToggle = document.querySelector('[data-menu-toggle]');
  const siteNav = document.querySelector('[data-site-nav]');

  if (menuToggle && siteNav) {
    const closeNav = function () {
      siteNav.classList.remove('is-open');
      menuToggle.setAttribute('aria-expanded', 'false');
    };

    menuToggle.addEventListener('click', function () {
      const open = siteNav.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', String(open));
    });

    siteNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', closeNav);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && siteNav.classList.contains('is-open')) {
        closeNav();
        menuToggle.focus();
      }
    });

    document.addEventListener('click', function (event) {
      if (siteNav.classList.contains('is-open') && !event.target.closest('.site-header')) {
        closeNav();
      }
    });
  }

  // 2. YouTube Thumbnail Fallback (maxresdefault -> hqdefault if missing or 120x90 gray placeholder)
  function applyThumbFallback(img) {
    if (!img || img.dataset.fallbackApplied === '1') return;
    const hqUrl = img.dataset.fallback;
    if (!hqUrl) return;
    img.dataset.fallbackApplied = '1';
    img.src = hqUrl;
  }

  document.querySelectorAll('img[data-fallback]').forEach(function (img) {
    img.addEventListener('error', function () {
      applyThumbFallback(img);
    });
    img.addEventListener('load', function () {
      if (img.naturalWidth > 0 && img.naturalWidth <= 120) {
        applyThumbFallback(img);
      }
    });
    if (img.complete && (img.naturalWidth === 0 || img.naturalWidth <= 120)) {
      applyThumbFallback(img);
    }
  });

  // 3. Hero Cinema Stage Switcher + Click-to-Play Facade
  const cinemaTabs = Array.from(document.querySelectorAll('[data-reel-tab]'));
  const cinemaFacade = document.getElementById('cinema-facade');
  const cinemaPoster = document.getElementById('cinema-poster');
  const cinemaEmbed = document.getElementById('cinema-embed');
  const specScope = document.getElementById('spec-scope');
  const specPipeline = document.getElementById('spec-pipeline');
  const specNote = document.getElementById('spec-note');
  const specYt = document.getElementById('spec-yt');

  const activeReel = {
    id: '9IwFGqBx01w',
    start: '',
    title: '2026 Showreel',
    ytUrl: 'https://youtu.be/9IwFGqBx01w'
  };

  function resetCinemaPlayer() {
    if (cinemaEmbed) {
      cinemaEmbed.innerHTML = '';
      cinemaEmbed.hidden = true;
    }
    if (cinemaFacade) {
      cinemaFacade.hidden = false;
    }
  }

  function selectCinemaTab(tab) {
    if (!tab) return;
    const ytId = tab.dataset.ytId || '';
    if (!ytId) return;

    activeReel.id = ytId;
    activeReel.start = tab.dataset.start || '';
    activeReel.title = tab.dataset.title || 'Showreel';
    activeReel.ytUrl = tab.dataset.ytUrl || ('https://www.youtube.com/watch?v=' + encodeURIComponent(ytId));

    cinemaTabs.forEach(function (btn) {
      const isCurrent = btn === tab;
      btn.classList.toggle('is-active', isCurrent);
      btn.setAttribute('aria-pressed', String(isCurrent));
    });

    resetCinemaPlayer();

    if (cinemaPoster) {
      cinemaPoster.dataset.fallbackApplied = '0';
      cinemaPoster.dataset.fallback = 'https://i.ytimg.com/vi/' + encodeURIComponent(ytId) + '/hqdefault.jpg';
      cinemaPoster.src = 'https://i.ytimg.com/vi/' + encodeURIComponent(ytId) + '/maxresdefault.jpg';
      cinemaPoster.alt = activeReel.title + ' preview';
    }

    if (cinemaFacade) {
      cinemaFacade.setAttribute('aria-label', 'Play ' + activeReel.title);
    }

    if (specScope) specScope.textContent = tab.dataset.scope || '';
    if (specPipeline) specPipeline.textContent = tab.dataset.pipeline || '';
    if (specNote) specNote.textContent = tab.dataset.note || '';
    if (specYt) specYt.href = activeReel.ytUrl;
  }

  if (cinemaTabs.length) {
    cinemaTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        selectCinemaTab(tab);
      });
    });
  }

  if (cinemaFacade && cinemaEmbed) {
    cinemaFacade.addEventListener('click', function () {
      const startParam = activeReel.start ? '&start=' + encodeURIComponent(activeReel.start) : '';
      const iframe = document.createElement('iframe');
      iframe.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(activeReel.id) + '?autoplay=1&rel=0' + startParam;
      iframe.title = activeReel.title;
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.allowFullscreen = true;

      cinemaEmbed.innerHTML = '';
      cinemaEmbed.appendChild(iframe);
      cinemaFacade.hidden = true;
      cinemaEmbed.hidden = false;
    });
  }

  // 4. Selected Works Category Filters
  const filterBtns = Array.from(document.querySelectorAll('[data-filter]'));
  const workItems = Array.from(document.querySelectorAll('[data-categories]'));

  if (filterBtns.length && workItems.length) {
    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const filter = btn.dataset.filter || 'all';
        filterBtns.forEach(function (item) {
          const isCurrent = item === btn;
          item.classList.toggle('is-active', isCurrent);
          item.setAttribute('aria-pressed', String(isCurrent));
        });

        workItems.forEach(function (card) {
          const categories = (card.dataset.categories || '').split(/\s+/);
          const match = filter === 'all' || categories.indexOf(filter) !== -1;
          card.classList.toggle('is-hidden', !match);
        });
      });
    });
  }

  // 5. Theater Lightbox Modal
  const modal = document.getElementById('theater-modal');
  const modalFrame = document.getElementById('theater-modal-frame');
  const modalTitle = document.getElementById('theater-modal-title');
  const modalNote = document.getElementById('theater-modal-note');
  const modalYt = document.getElementById('theater-modal-yt');
  const modalCloseBtn = document.querySelector('[data-modal-close]');
  let lastTrigger = null;

  function openTheaterModal(trigger) {
    if (!modal || !modalFrame) return;
    const ytId = trigger.dataset.ytId;
    if (!ytId) return;

    resetCinemaPlayer();

    const startParam = trigger.dataset.start ? '&start=' + encodeURIComponent(trigger.dataset.start) : '';
    const title = trigger.dataset.title || 'Showreel';
    const note = trigger.dataset.note || '';
    const ytUrl = trigger.dataset.ytUrl || ('https://www.youtube.com/watch?v=' + encodeURIComponent(ytId));

    lastTrigger = trigger;
    if (modalTitle) modalTitle.textContent = title;
    if (modalNote) modalNote.textContent = note;
    if (modalYt) modalYt.href = ytUrl;
    modalFrame.title = title;
    modalFrame.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(ytId) + '?autoplay=1&rel=0' + startParam;

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (modalCloseBtn) modalCloseBtn.focus();
  }

  function closeTheaterModal() {
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (modalFrame) modalFrame.src = 'about:blank';
    document.body.style.overflow = '';
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      try {
        lastTrigger.focus({ preventScroll: true });
      } catch (e) {
        lastTrigger.focus();
      }
    }
    lastTrigger = null;
  }

  document.querySelectorAll('[data-open-modal]').forEach(function (trigger) {
    trigger.addEventListener('click', function () {
      openTheaterModal(trigger);
    });
  });

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', closeTheaterModal);
  }

  if (modal) {
    modal.addEventListener('click', function (event) {
      if (event.target === modal) {
        closeTheaterModal();
      }
    });
  }

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      closeTheaterModal();
    }
  });

  // 6. Direct Email Copy Feedback
  function fallbackCopy(text) {
    const helper = document.createElement('textarea');
    helper.value = text;
    helper.setAttribute('readonly', '');
    helper.style.position = 'absolute';
    helper.style.left = '-9999px';
    document.body.appendChild(helper);
    helper.select();
    try {
      document.execCommand('copy');
    } catch (e) {
      // Ignore fallback errors in restricted contexts
    }
    document.body.removeChild(helper);
  }

  document.querySelectorAll('[data-copy-email]').forEach(function (btn) {
    let timerId = null;
    btn.addEventListener('click', function () {
      const email = btn.dataset.copyEmail || 'talhaorakci356@gmail.com';
      const defaultLabel = btn.dataset.defaultLabel || btn.textContent;
      if (!btn.dataset.defaultLabel) btn.dataset.defaultLabel = defaultLabel;

      const finish = function () {
        btn.textContent = 'Copied';
        btn.classList.add('is-copied');
        if (timerId) window.clearTimeout(timerId);
        timerId = window.setTimeout(function () {
          btn.textContent = btn.dataset.defaultLabel;
          btn.classList.remove('is-copied');
        }, 2000);
      };

      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard
          .writeText(email)
          .then(finish)
          .catch(function () {
            fallbackCopy(email);
            finish();
          });
      } else {
        fallbackCopy(email);
        finish();
      }
    });
  });

  // 7. Contact Form (FormSubmit AJAX for static/GitHub Pages hosting with mailto fallback)
  const contactForm = document.getElementById('contact-form');
  const formStatus = document.getElementById('form-status');

  if (contactForm && formStatus) {
    const submitBtn = contactForm.querySelector('.submit-btn');

    const openMailtoFallback = function (name, email, message) {
      const subject = encodeURIComponent('Portfolio Inquiry from ' + (name || 'Studio / Client'));
      const body = encodeURIComponent(
        'Name: ' + (name || 'Not provided') + '\nEmail: ' + email + '\n\nMessage:\n' + message
      );
      window.location.href = 'mailto:talhaorakci356@gmail.com?subject=' + subject + '&body=' + body;
    };

    contactForm.addEventListener('submit', function (event) {
      event.preventDefault();

      const formData = new FormData(contactForm);
      const name = String(formData.get('name') || '').trim();
      const email = String(formData.get('email') || '').trim();
      const message = String(formData.get('message') || '').trim();
      const honeypot = String(formData.get('_honey') || '').trim();

      formStatus.className = 'form-status';

      if (!email || !message) {
        formStatus.classList.add('is-error');
        formStatus.textContent = 'Please fill in your email and message.';
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';
      }
      formStatus.textContent = 'Sending message...';

      fetch('https://formsubmit.co/ajax/talhaorakci356@gmail.com', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          name: name || 'Portfolio Visitor',
          email: email,
          message: message,
          _subject: 'Portfolio Inquiry from ' + (name || email),
          _replyto: email,
          _template: 'table',
          _honey: honeypot
        })
      })
        .then(function (res) {
          return res
            .json()
            .catch(function () {
              return {};
            })
            .then(function (data) {
              return { ok: res.ok, status: res.status, data: data };
            });
        })
        .then(function (result) {
          const data = result.data || {};
          if (result.ok && (data.success === true || data.success === 'true')) {
            contactForm.reset();
            formStatus.classList.add('is-success');
            formStatus.textContent = 'Message sent! I will get back to you shortly.';
            return;
          }
          if (typeof data.message === 'string' && /activat/i.test(data.message)) {
            formStatus.classList.add('is-error');
            formStatus.textContent =
              'Form activation email sent to talhaorakci356@gmail.com. Meanwhile, please email talhaorakci356@gmail.com directly.';
            return;
          }
          throw new Error(data.message || ('HTTP ' + result.status));
        })
        .catch(function () {
          formStatus.classList.add('is-error');
          formStatus.textContent =
            'Could not send online right now — opening your email client (talhaorakci356@gmail.com).';
          openMailtoFallback(name, email, message);
        })
        .finally(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Send Message';
          }
        });
    });
  }
})();
