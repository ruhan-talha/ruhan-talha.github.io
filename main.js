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
        btn.textContent = getTranslation('common.copied');
        btn.classList.add('is-copied');
        if (timerId) window.clearTimeout(timerId);
        timerId = window.setTimeout(function () {
          btn.textContent = getTranslation('common.copy');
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

  // 7. Contact Form (Web3Forms AJAX for static/GitHub Pages hosting with mailto fallback)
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

      formStatus.className = 'form-status';

      if (!email || !message) {
        formStatus.classList.add('is-error');
        formStatus.textContent = getTranslation('form.validation');
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = getTranslation('form.sendingBtn');
      }
      formStatus.textContent = getTranslation('form.sendingStatus');

      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          access_key: '4f309d46-3ccd-4e36-9254-948b98972e2c',
          from_name: 'Talha Orakci Portfolio',
          subject: 'Portfolio Inquiry from ' + (name || email),
          name: name || 'Portfolio Visitor',
          email: email,
          replyto: email,
          message: message,
          botcheck: Boolean(formData.get('botcheck'))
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
          if (result.ok && data.success === true) {
            contactForm.reset();
            formStatus.classList.add('is-success');
            formStatus.textContent = getTranslation('form.success');
            return;
          }
          throw new Error(data.message || ('HTTP ' + result.status));
        })
        .catch(function () {
          formStatus.classList.add('is-error');
          formStatus.textContent = getTranslation('form.error');
          openMailtoFallback(name, email, message);
        })
        .finally(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = getTranslation('form.submit');
          }
        });
    });
  }
  // 8. Bilingual (EN / TR) Localization, CV Switcher & Scroll Spy
  const CV_PATHS = {
    en: {
      href: 'cv/Talha_Orakci_3D_Animator_CV_EN_Final.pdf',
      filename: 'Talha_Orakci_3D_Animator_CV_EN_Final.pdf'
    },
    tr: {
      href: 'cv/Talha_Orakci_3D_Animator_CV_TR_Final.pdf',
      filename: 'Talha_Orakci_3D_Animator_CV_TR_Final.pdf'
    }
  };

  const TRANSLATIONS = {
    en: {
      'meta.title': 'Talha Orakçı — 3D Character Rigger & Game Animator',
      'meta.desc':
        'Talha Orakçı — 3D Character Rigger and Game Animator specializing in Blender 5.0 character rigs, facial UI panels, and real-time combat/locomotion for Unity and Unreal Engine.',
      'lang.switcherAria': 'Language switcher',
      'intro.hint': 'Click or scroll to enter',
      'nav.showreel': 'Showreel',
      'nav.works': 'Works',
      'nav.pipeline': 'Pipeline',
      'nav.about': 'About',
      'nav.contact': 'Contact',
      'hero.title': 'Character Rigging<br>&amp; Game Animation.',
      'hero.status': 'Available · Full-time & Remote · GMT+3',
      'hero.pitch':
        'Blender 5.0 rigs and real-time gameplay animation for Unity and Unreal Engine — 100+ characters rigged, 1,000+ clips shipped.',
      'hero.openCv': 'Open CV (PDF) ↗',
      'common.copy': 'Copy',
      'common.copied': 'Copied',
      'reels.tab.showreel2026': '2026 Showreel',
      'reels.tab.rigging': 'Rigging',
      'reels.tab.facial': 'Facial UI',
      'reels.tab.animation': 'Animation',
      'reels.play': 'Play Reel',
      'spec.scope': 'Scope',
      'spec.pipeline': 'Pipeline',
      'spec.note': 'Note',
      'works.heading': 'Selected Works',
      'works.sub': 'Eight game-ready reels separated clearly by rigging and animation ownership.',
      'works.filter.all': 'All',
      'works.filter.rigging': 'Rigging',
      'works.filter.animation': 'Animation',
      'works.item1.title': '2026 Showreel',
      'works.item1.stack': 'Blender · Unity · Unreal',
      'works.item1.desc':
        'Combined reel covering custom skeletal setups, facial controls, and engine-ready game cycles.',
      'works.item1.note':
        'Full 2026 highlight reel — custom character rigging, deformation & game animation.',
      'works.item2.title': 'Animation Showreel',
      'works.item2.stack': 'Blender · Combat & Locomotion',
      'works.item2.desc':
        'Hand-keyed character movement, attack anticipation, hit impacts, and clean gameplay loops.',
      'works.item2.note':
        'Keyframed melee combat, locomotion transitions, and weight-driven game cycles.',
      'works.item3.title': 'Rig Showreel',
      'works.item3.stack': 'Blender · Custom Rig & IK/FK',
      'works.item3.desc':
        'Full skeletal control rig, seamless IK/FK snapping, and range-of-motion deformation tests.',
      'works.item3.note':
        'Deform skeleton hierarchy, IK/FK limb switching, and extreme pose weighting.',
      'works.item4.title': 'Venom Rig',
      'works.item4.stack': 'Blender · Creature Rig',
      'works.item4.desc':
        'Non-humanoid torso, shoulder, and jaw rigging engineered for heavy muscular deformation.',
      'works.item4.note':
        'Creature anatomy rig focused on shoulder mass, jaw articulation, and weight painting.',
      'works.item5.title': 'Face Rig Panel Showreel',
      'works.item5.stack': 'Blender · Facial UI',
      'works.item5.desc':
        'Custom Python facial control board driving blendshape expressions and eyelid/lip deformation.',
      'works.item5.note':
        'Custom Blender facial picker UI driving expressive phoneme and eye controls.',
      'works.item6.title': 'FPS Character Showreel',
      'works.item6.stack': 'Blender · First-Person',
      'works.item6.desc':
        'First-person weapon rig transitions, snappy reload beats, and tactical idle/fire sets.',
      'works.item6.note':
        'First-person weapon handling, equip/reload timing, and camera-space readability.',
      'works.item7.title': 'Mobile Game Goblin — Unity',
      'works.item7.stack': 'Blender · Unity',
      'works.item7.desc':
        'Complete creature idle, sprint, and attack set authored in Blender and validated in Unity.',
      'works.item7.note':
        'Mobile-budget creature animation clips rigged in Blender and verified in Unity.',
      'works.item8.title': 'Mobile Game Golem — Unity',
      'works.item8.stack': 'Blender · Unity · Combat',
      'works.item8.desc':
        'Heavy boss timing, impact follow-through, and clean FBX export tested live inside Unity.',
      'works.item8.note':
        'Heavy boss locomotion, ground slams, and engine state transitions in Unity.',
      'cap.heading': 'Rigging & Animation',
      'cap.sub':
        'Equal production depth across character rigging and real-time gameplay animation — engineered to work seamlessly together in Unity and Unreal Engine.',
      'cap.p1.eyebrow': '01 · Character Rigging',
      'cap.p1.title': 'Character Rigging',
      'cap.p1.lead':
        'Animator-first skeletal setups engineered for clean deformation, fast iteration, and strict game-engine bone budgets.',
      'cap.p1.i1.title': 'Biped & Creature Skeletons',
      'cap.p1.i1.desc':
        'Humanoids, quadrupeds, and creatures built with clean DEF / ORG / CTRL deform hierarchies.',
      'cap.p1.i2.title': 'IK/FK & Constraint Systems',
      'cap.p1.i2.desc':
        'Seamless limb switching, space switching, twist/bendy bones, and intuitive N-Panel controls.',
      'cap.p1.i3.title': 'Facial Rigging & Custom UI',
      'cap.p1.i3.desc':
        'Expressive blendshapes, eyelid/jaw mechanics, and dedicated Blender facial picker panels.',
      'cap.p1.i4.title': 'Precision Weight Painting',
      'cap.p1.i4.desc':
        'Clean joint roll-offs and muscle-preserving skinning stress-tested under extreme poses.',
      'cap.p2.eyebrow': '02 · Game Animation',
      'cap.p2.title': 'Game Animation',
      'cap.p2.lead':
        'Weight-driven character motion crafted for crisp gameplay feel, silhouette clarity, and seamless in-engine transitions.',
      'cap.p2.i1.title': 'Combat & Melee Sets',
      'cap.p2.i1.desc':
        'Snappy anticipation, readable hit-frames, impact weight, hit-reacts, and clean recovery windows.',
      'cap.p2.i2.title': 'Locomotion & State Loops',
      'cap.p2.i2.desc':
        'Seamless Idle, Walk, Run, Sprint, turns, starts/stops, and root-motion polish with zero foot sliding.',
      'cap.p2.i3.title': 'First-Person & Weapon Sets',
      'cap.p2.i3.desc':
        'Tactical FPS weapon handling, snappy reload beats, recoil/follow-through, and camera-space clarity.',
      'cap.p2.i4.title': 'Mocap Cleanup & Engine QA',
      'cap.p2.i4.desc':
        'Rokoko & Mixamo retargeting, hand-keyed polish, and live transition verification in Unity & Unreal.',
      'cap.p2.pill1': '1,000+ Clips Shipped',
      'cap.tool.caption': 'Custom Pipeline Tool · Blender 5.0 bpy',
      'cap.tool.desc':
        'Custom Python add-on bridging both disciplines — faster rig rebuilds and clean deform-only exports ready to animate.',
      'about.m1': 'Years in 3D Production',
      'about.m2': 'Characters Rigged',
      'about.m3': 'Game Animations Shipped',
      'about.m4': 'Delivered Client Projects',
      'about.expHeading': 'Experience',
      'about.expSub':
        'Studio production, remote game pipelines, and independent rigging deliveries.',
      'about.downloadCv': 'Download CV (PDF) ↓',
      'about.exp1.role': '3D Generalist Lead & Animation Director',
      'about.exp1.impact':
        'Led a 4-person artist and editing team across 4 commercial brand campaigns, overseeing modeling, rigging, animation QA, and final delivery schedules.',
      'about.exp1.dates': 'Jan 2025 – Jun 2025',
      'about.exp2.role': '3D Game Animator & Character Rigger (Remote)',
      'about.exp2.impact':
        'Rigged and animated 100+ characters (bipeds, animals, creatures), delivering 1,000+ mobile-optimized game clips (10+ per character) with IK/FK and shape keys.',
      'about.exp2.dates': 'May 2023 – Dec 2024',
      'about.exp3.studio': 'Ministry of Agriculture & Forestry',
      'about.exp3.role': 'Character Rigger — Ormanın Dostları',
      'about.exp3.impact':
        'Rigged 12 characters (4 main, 8 supporting) in Blender for an 8-episode animated series with clean deformation and facial/body controls.',
      'about.exp3.dates': 'Jan 2023 – Jun 2023',
      'about.exp4.studio': 'Global & Local Clients',
      'about.exp4.role': 'Freelance 3D Animator & Character Rigger',
      'about.exp4.impact':
        '50+ delivered character, weapon, and combat animation packs for Unity and Unreal Engine 4/5 alongside promotional trailers and 3D product renders.',
      'about.exp4.dates': 'Aug 2019 – Present',
      'about.s1.heading': 'Core 3D & Rigging',
      'about.s1.i1': 'Blender 5.0 / 3.6 (Primary)',
      'about.s1.i2': 'Python bpy Rig Tooling',
      'about.s1.i3': 'Custom Facial UI Panels',
      'about.s1.i4': 'IK/FK & Weight Painting',
      'about.s2.heading': 'Engines & Mocap',
      'about.s2.i4': 'Rokoko & Mixamo Cleanup',
      'about.s3.heading': 'Post-Production & Languages',
      'about.s3.i3': 'Turkish (Native · C2)',
      'about.s3.i4': 'English (Professional · C1)',
      'contact.heading': "Let's work together.",
      'contact.lead':
        'Open to full-time roles and remote studio contracts — based in Konya, Türkiye (GMT+3). Reach out directly by email or leave project details in the form.',
      'contact.cvPdf': 'CV PDF ↗',
      'form.nameLabel': 'Name',
      'form.namePlaceholder': 'Your name',
      'form.emailLabel': 'Email *',
      'form.emailPlaceholder': 'you@studio.com',
      'form.msgLabel': 'Message *',
      'form.msgPlaceholder': 'Role, timeline, or rigging/animation scope...',
      'form.submit': 'Send Message',
      'form.sendingBtn': 'Sending...',
      'form.sendingStatus': 'Sending message...',
      'form.validation': 'Please fill in your email and message.',
      'form.success': 'Message sent! I will get back to you shortly.',
      'form.error':
        'Could not send online right now — opening your email client (talhaorakci356@gmail.com).',
      'footer.email': 'Email',
      'footer.cv': 'CV',
      'modal.openYt': 'Open on YouTube ↗',
      'modal.closeAria': 'Close video'
    },
    tr: {
      'meta.title': 'Talha Orakçı — 3D Karakter Rigger & Oyun Animatörü',
      'meta.desc':
        'Talha Orakçı — Blender 5.0 karakter rigleri, özel yüz kontrol panelleri ve Unity / Unreal Engine için gerçek zamanlı oyun animasyonları üreten 3D Karakter Rigger ve Oyun Animatörü.',
      'lang.switcherAria': 'Dil seçimi',
      'intro.hint': 'Giriş için tıklayın veya kaydırın',
      'nav.showreel': 'Showreel',
      'nav.works': 'Çalışmalar',
      'nav.pipeline': 'Pipeline',
      'nav.about': 'Hakkımda',
      'nav.contact': 'İletişim',
      'hero.title': 'Karakter Rigging<br>&amp; Oyun Animasyonu.',
      'hero.status': 'Müsait · Tam Zamanlı & Uzaktan · GMT+3',
      'hero.pitch':
        'Unity ve Unreal Engine için Blender 5.0 karakter rigleri ve gerçek zamanlı oyun animasyonları — 100+ karakter rigi, 1.000+ teslim edilen klip.',
      'hero.openCv': 'CV Aç (PDF) ↗',
      'common.copy': 'Kopyala',
      'common.copied': 'Kopyalandı',
      'reels.tab.showreel2026': '2026 Showreel',
      'reels.tab.rigging': 'Rigging',
      'reels.tab.facial': 'Yüz Arayüzü',
      'reels.tab.animation': 'Animasyon',
      'reels.play': 'Oynat',
      'spec.scope': 'Kapsam',
      'spec.pipeline': 'Pipeline',
      'spec.note': 'Not',
      'works.heading': 'Seçili Çalışmalar',
      'works.sub':
        'Rigging ve animasyon sorumluluklarına göre ayrılmış, oyun motoruna hazır sekiz çalışma.',
      'works.filter.all': 'Tümü',
      'works.filter.rigging': 'Rigging',
      'works.filter.animation': 'Animasyon',
      'works.item1.title': '2026 Showreel',
      'works.item1.stack': 'Blender · Unity · Unreal',
      'works.item1.desc':
        'Özel iskelet kurulumları, yüz kontrolleri ve oyun motoruna hazır döngüleri kapsayan karma reel.',
      'works.item1.note':
        '2026 öne çıkanlar — özel karakter rigging, deformasyon ve oyun animasyonu.',
      'works.item2.title': 'Animasyon Showreel',
      'works.item2.stack': 'Blender · Dövüş & Hareket',
      'works.item2.desc':
        'El yapımı (keyframe) karakter hareketleri, saldırı beklentisi, vuruş etkileri ve akıcı oyun döngüleri.',
      'works.item2.note':
        'Keyframe yakın dövüş, locomotion geçişleri ve ağırlık odaklı oyun döngüleri.',
      'works.item3.title': 'Rig Showreel',
      'works.item3.stack': 'Blender · Özel Rig & IK/FK',
      'works.item3.desc':
        'Tam iskelet kontrol rigi, kesintisiz IK/FK geçişleri ve ekstrem poz deformasyon testleri.',
      'works.item3.note':
        'Deform kemik hiyerarşisi, IK/FK uzuv geçişi ve ekstrem poz ağırlık testleri.',
      'works.item4.title': 'Venom Rig',
      'works.item4.stack': 'Blender · Yaratık Rigi',
      'works.item4.desc':
        'Yoğun kas deformasyonu için tasarlanmış insan dışı gövde, omuz ve çene rigi.',
      'works.item4.note':
        'Omuz kütlesi, çene artikülasyonu ve weight painting odaklı yaratık anatomi rigi.',
      'works.item5.title': 'Yüz Rig Paneli Showreel',
      'works.item5.stack': 'Blender · Yüz Arayüzü',
      'works.item5.desc':
        'Blendshape ifadelerini ve göz kapağı/dudak deformasyonunu yöneten özel Python yüz kontrol paneli.',
      'works.item5.note':
        'Fonem ve göz kontrollerini yöneten özel Blender yüz seçici arayüzü.',
      'works.item6.title': 'FPS Karakter Showreel',
      'works.item6.stack': 'Blender · Birinci Şahıs',
      'works.item6.desc':
        'Birinci şahıs silah rig geçişleri, seri şarjör değiştirme vuruşları ve taktiksel bekleme/ateş setleri.',
      'works.item6.note':
        'Birinci şahıs silah kullanımı, kuşanma/şarjör zamanlaması ve kamera alanı okunabilirliği.',
      'works.item7.title': 'Mobil Oyun Goblin — Unity',
      'works.item7.stack': 'Blender · Unity',
      'works.item7.desc':
        'Blender’da üretilip Unity içinde doğrulanan eksiksiz yaratık bekleme, koşu ve saldırı seti.',
      'works.item7.note':
        'Blender’da riglenip Unity’de doğrulanan mobil bütçeli yaratık animasyon klipleri.',
      'works.item8.title': 'Mobil Oyun Golem — Unity',
      'works.item8.stack': 'Blender · Unity · Dövüş',
      'works.item8.desc':
        'Ağır boss zamanlaması, darbe devamlılığı ve Unity içinde canlı test edilmiş temiz FBX çıktısı.',
      'works.item8.note':
        'Ağır boss hareketleri, yer sarsıntısı saldırıları ve Unity durum geçişleri.',
      'cap.heading': 'Rigging & Animasyon',
      'cap.sub':
        'Karakter rigging ve gerçek zamanlı oyun animasyonunda eşit üretim derinliği — Unity ve Unreal Engine’de sorunsuz çalışacak şekilde tasarlandı.',
      'cap.p1.eyebrow': '01 · Karakter Rigging',
      'cap.p1.title': 'Karakter Rigging',
      'cap.p1.lead':
        'Temiz deformasyon, hızlı iterasyon ve sıkı oyun motoru kemik bütçeleri için animatör odaklı iskelet kurulumları.',
      'cap.p1.i1.title': 'Biped & Yaratık İskeletleri',
      'cap.p1.i1.desc':
        'Temiz DEF / ORG / CTRL deform hiyerarşileriyle kurulan insansı, dört ayaklı ve yaratık rigleri.',
      'cap.p1.i2.title': 'IK/FK & Constraint Sistemleri',
      'cap.p1.i2.desc':
        'Sorunsuz uzuv geçişi, space switching, twist/bendy kemikler ve sezgisel N-Panel kontrolleri.',
      'cap.p1.i3.title': 'Yüz Rigi & Özel Arayüz',
      'cap.p1.i3.desc':
        'İfade gücü yüksek blendshape’ler, göz kapağı/çene mekanikleri ve özel Blender yüz kontrol panelleri.',
      'cap.p1.i4.title': 'Hassas Weight Painting',
      'cap.p1.i4.desc':
        'Ekstrem pozlarda stres testinden geçirilmiş temiz eklem geçişleri ve hacim koruyan skinning.',
      'cap.p2.eyebrow': '02 · Oyun Animasyonu',
      'cap.p2.title': 'Oyun Animasyonu',
      'cap.p2.lead':
        'Net oynanış hissi, siluet okunabilirliği ve oyun motoru içi pürüzsüz geçişler için ağırlık odaklı karakter hareketleri.',
      'cap.p2.i1.title': 'Dövüş & Yakın Muharebe Setleri',
      'cap.p2.i1.desc':
        'Keskin beklenti (anticipation), okunabilir vuruş kareleri, darbe ağırlığı ve toparlanma pencereleri.',
      'cap.p2.i2.title': 'Locomotion & Durum Döngüleri',
      'cap.p2.i2.desc':
        'Ayak kayması olmadan pürüzsüz Idle, Walk, Run, Sprint, dönüş, başlangıç/duruş ve root-motion.',
      'cap.p2.i3.title': 'Birinci Şahıs & Silah Setleri',
      'cap.p2.i3.desc':
        'Taktiksel FPS silah kullanımı, akıcı reload ritmi, geri tepme ve kamera açısı netliği.',
      'cap.p2.i4.title': 'Mocap Temizliği & Motor QA',
      'cap.p2.i4.desc':
        'Rokoko ve Mixamo retargeting, el yapımı keyframe cilası ve Unity/Unreal canlı geçiş doğrulaması.',
      'cap.p2.pill1': '1.000+ Teslim Edilen Klip',
      'cap.tool.caption': 'Özel Pipeline Aracı · Blender 5.0 bpy',
      'cap.tool.desc':
        'Her iki disiplini birleştiren özel Python eklentisi — daha hızlı rig kurulumu ve animasyona hazır deform-only FBX çıktısı.',
      'about.m1': 'Yıllık 3D Üretim Deneyimi',
      'about.m2': 'Riglenen Karakter',
      'about.m3': 'Teslim Edilen Oyun Animasyonu',
      'about.m4': 'Tamamlanan Müşteri Projesi',
      'about.expHeading': 'Deneyim',
      'about.expSub':
        'Stüdyo üretimi, uzaktan oyun pipeline’ları ve bağımsız rigging teslimatları.',
      'about.downloadCv': 'CV İndir (PDF) ↓',
      'about.exp1.role': '3D Generalist Lideri & Animasyon Yönetmeni',
      'about.exp1.impact':
        '4 ticari marka kampanyasında 4 kişilik sanatçı ve kurgu ekibini yönetti; modelleme, rigging, animasyon kalite kontrol ve teslim takvimlerini koordine etti.',
      'about.exp1.dates': 'Oca 2025 – Haz 2025',
      'about.exp2.role': '3D Oyun Animatörü & Karakter Rigger (Uzaktan)',
      'about.exp2.impact':
        '100+ karakterin (biped, hayvan, yaratık) rig ve animasyonunu üstlenerek IK/FK ve shape key destekli 1.000+ mobil optimize oyun klibi teslim etti.',
      'about.exp2.dates': 'May 2023 – Ara 2024',
      'about.exp3.studio': 'T.C. Tarım ve Orman Bakanlığı',
      'about.exp3.role': 'Karakter Rigger — Ormanın Dostları',
      'about.exp3.impact':
        '8 bölümlük çizgi dizi için 12 karakterin (4 ana, 8 yan) Blender’da temiz deformasyonlu vücut ve yüz riglerini hazırladı.',
      'about.exp3.dates': 'Oca 2023 – Haz 2023',
      'about.exp4.studio': 'Global & Yerel Müşteriler',
      'about.exp4.role': 'Freelance 3D Animatör & Karakter Rigger',
      'about.exp4.impact':
        'Unity ve Unreal Engine 4/5 için 50+ karakter, silah ve dövüş animasyon paketi ile tanıtım fragmanları ve 3D ürün renderları teslim etti.',
      'about.exp4.dates': 'Ağu 2019 – Günümüz',
      'about.s1.heading': 'Temel 3D & Rigging',
      'about.s1.i1': 'Blender 5.0 / 3.6 (Ana Araç)',
      'about.s1.i2': 'Python bpy Rig Araçları',
      'about.s1.i3': 'Özel Yüz Kontrol Panelleri',
      'about.s1.i4': 'IK/FK & Weight Painting',
      'about.s2.heading': 'Oyun Motorları & Mocap',
      'about.s2.i4': 'Rokoko & Mixamo Temizliği',
      'about.s3.heading': 'Post-Prodüksiyon & Diller',
      'about.s3.i3': 'Türkçe (Ana Dil · C2)',
      'about.s3.i4': 'İngilizce (Profesyonel · C1)',
      'contact.heading': 'Birlikte çalışalım.',
      'contact.lead':
        'Tam zamanlı pozisyonlara ve uzaktan stüdyo sözleşmelerine açığım — Konya, Türkiye (GMT+3). Doğrudan e-posta gönderebilir veya form üzerinden proje detaylarını paylaşabilirsiniz.',
      'contact.cvPdf': 'CV PDF ↗',
      'form.nameLabel': 'İsim',
      'form.namePlaceholder': 'Adınız',
      'form.emailLabel': 'E-posta *',
      'form.emailPlaceholder': 'siz@studyo.com',
      'form.msgLabel': 'Mesaj *',
      'form.msgPlaceholder': 'Pozisyon, zaman planı veya rigging/animasyon kapsamı...',
      'form.submit': 'Mesaj Gönder',
      'form.sendingBtn': 'Gönderiliyor...',
      'form.sendingStatus': 'Mesaj gönderiliyor...',
      'form.validation': 'Lütfen e-posta ve mesaj alanlarını doldurun.',
      'form.success': 'Mesajınız iletildi! En kısa sürede dönüş yapacağım.',
      'form.error':
        'Çevrimiçi gönderilemedi — e-posta istemciniz açılıyor (talhaorakci356@gmail.com).',
      'footer.email': 'E-posta',
      'footer.cv': 'CV',
      'modal.openYt': "YouTube'da Aç ↗",
      'modal.closeAria': 'Videoyu kapat'
    }
  };

  const REEL_TRANSLATIONS = {
    en: {
      showreel2026: {
        title: '2026 Showreel',
        scope: 'Rigging, Deformation & Game Animation',
        pipeline: 'Blender 5.0 · Unity · Unreal',
        note: 'Full 2026 highlight reel across character rigging and gameplay cycles'
      },
      rigging: {
        title: 'Rig Showreel',
        scope: 'Custom Skeletal Rigging & Weighting',
        pipeline: 'Blender · Custom Rig · IK/FK',
        note: 'Deform bone hierarchy, limb IK/FK switching, extreme pose stress tests'
      },
      facial: {
        title: 'Face Rig Panel Showreel',
        scope: 'Facial Rigging & Custom UI Panel',
        pipeline: 'Blender · Python UI · Expressions',
        note: 'Animator-friendly facial control board and clean expression deformation'
      },
      animation: {
        title: 'Animation Showreel',
        scope: 'Combat, Locomotion & Performance',
        pipeline: 'Blender · Unity · Game-Ready',
        note: 'Weight, anticipation, hit-impact readability, and seamless game loops'
      }
    },
    tr: {
      showreel2026: {
        title: '2026 Showreel',
        scope: 'Rigging, Deformasyon & Oyun Animasyonu',
        pipeline: 'Blender 5.0 · Unity · Unreal',
        note: 'Karakter rigging ve oyun döngülerini kapsayan 2026 öne çıkanlar'
      },
      rigging: {
        title: 'Rig Showreel',
        scope: 'Özel İskelet Rigging & Weighting',
        pipeline: 'Blender · Özel Rig · IK/FK',
        note: 'Deform kemik hiyerarşisi, IK/FK geçişi ve ekstrem poz stres testleri'
      },
      facial: {
        title: 'Yüz Rig Paneli Showreel',
        scope: 'Yüz Rigi & Özel Kontrol Paneli',
        pipeline: 'Blender · Python UI · İfadeler',
        note: 'Animatör dostu yüz kontrol paneli ve temiz ifade deformasyonları'
      },
      animation: {
        title: 'Animasyon Showreel',
        scope: 'Dövüş, Locomotion & Performans',
        pipeline: 'Blender · Unity · Oyun Hazır',
        note: 'Ağırlık, beklenti, vuruş netliği ve kesintisiz oyun döngüleri'
      }
    }
  };

  let currentLang = 'en';

  function getTranslation(key) {
    const dict = TRANSLATIONS[currentLang] || TRANSLATIONS.en;
    return dict[key] || TRANSLATIONS.en[key] || '';
  }

  function applyLanguage(lang) {
    currentLang = lang === 'tr' ? 'tr' : 'en';
    const dict = TRANSLATIONS[currentLang];

    document.documentElement.lang = currentLang;
    document.title = dict['meta.title'];
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', dict['meta.desc']);

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      const key = el.dataset.i18n;
      if (dict[key] !== undefined) {
        el.textContent = dict[key];
      }
    });

    document.querySelectorAll('[data-i18n-html]').forEach(function (el) {
      const key = el.dataset.i18nHtml;
      if (dict[key] !== undefined) {
        el.innerHTML = dict[key];
      }
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      const key = el.dataset.i18nPlaceholder;
      if (dict[key] !== undefined) {
        el.setAttribute('placeholder', dict[key]);
      }
    });

    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      const key = el.dataset.i18nAria;
      if (dict[key] !== undefined) {
        el.setAttribute('aria-label', dict[key]);
      }
    });

    // Update all CV links (EN vs TR)
    const cvTarget = CV_PATHS[currentLang];
    document.querySelectorAll('[data-cv-link]').forEach(function (link) {
      link.setAttribute('href', cvTarget.href);
      if (link.hasAttribute('data-cv-download')) {
        link.setAttribute('download', cvTarget.filename);
      }
    });

    // Update cinema reel tabs & active spec bar without resetting playback
    const reelDict = REEL_TRANSLATIONS[currentLang];
    cinemaTabs.forEach(function (tab) {
      const key = tab.dataset.reelKey;
      if (key && reelDict[key]) {
        tab.dataset.title = reelDict[key].title;
        tab.dataset.scope = reelDict[key].scope;
        tab.dataset.pipeline = reelDict[key].pipeline;
        tab.dataset.note = reelDict[key].note;
      }
    });

    const activeTab = cinemaTabs.find(function (tab) {
      return tab.classList.contains('is-active');
    });
    if (activeTab) {
      activeReel.title = activeTab.dataset.title || activeReel.title;
      if (specScope) specScope.textContent = activeTab.dataset.scope || '';
      if (specPipeline) specPipeline.textContent = activeTab.dataset.pipeline || '';
      if (specNote) specNote.textContent = activeTab.dataset.note || '';
      if (cinemaFacade) {
        const playPrefix = currentLang === 'tr' ? 'Oynat: ' : 'Play ';
        cinemaFacade.setAttribute('aria-label', playPrefix + activeReel.title);
      }
    }

    // Update work card modal triggers
    document.querySelectorAll('[data-open-modal][data-work-key]').forEach(function (trigger) {
      const key = trigger.dataset.workKey;
      const titleKey = 'works.' + key + '.title';
      const noteKey = 'works.' + key + '.note';
      if (dict[titleKey]) {
        trigger.dataset.title = dict[titleKey];
        const watchPrefix = currentLang === 'tr' ? 'İzle: ' : 'Watch ';
        trigger.setAttribute('aria-label', watchPrefix + dict[titleKey]);
      }
      if (dict[noteKey]) {
        trigger.dataset.note = dict[noteKey];
      }
    });

    // Reset copy button default labels
    document.querySelectorAll('[data-copy-email]').forEach(function (btn) {
      btn.dataset.defaultLabel = dict['common.copy'];
      if (!btn.classList.contains('is-copied')) {
        btn.textContent = dict['common.copy'];
      }
    });

    // Update language switcher buttons
    document.querySelectorAll('[data-lang-btn]').forEach(function (btn) {
      const isCurrent = btn.dataset.langBtn === currentLang;
      btn.classList.toggle('is-active', isCurrent);
      btn.setAttribute('aria-pressed', String(isCurrent));
    });

    try {
      window.localStorage.setItem('portfolio_lang', currentLang);
    } catch (e) {
      // Ignore storage restrictions
    }
  }

  document.querySelectorAll('[data-lang-btn]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const targetLang = btn.dataset.langBtn === 'tr' ? 'tr' : 'en';
      if (targetLang !== currentLang) {
        applyLanguage(targetLang);
      }
    });
  });

  // Initial language resolution: ?lang=tr|en -> localStorage -> default 'en'
  (function initLanguage() {
    let initialLang = 'en';
    try {
      const params = new URLSearchParams(window.location.search);
      const urlLang = (params.get('lang') || '').toLowerCase();
      if (urlLang === 'tr' || urlLang === 'en') {
        initialLang = urlLang;
      } else {
        const saved = window.localStorage.getItem('portfolio_lang');
        if (saved === 'tr' || saved === 'en') {
          initialLang = saved;
        }
      }
    } catch (e) {
      initialLang = 'en';
    }
    applyLanguage(initialLang);
  })();

  // 9. Header Nav Scroll Spy
  const navLinks = Array.from(document.querySelectorAll('.site-nav .nav-link[href^="#"]'));
  const observedSections = navLinks
    .map(function (link) {
      const id = link.getAttribute('href').slice(1);
      return document.getElementById(id);
    })
    .filter(Boolean);

  if (observedSections.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          const activeId = '#' + entry.target.id;
          navLinks.forEach(function (link) {
            link.classList.toggle('is-active', link.getAttribute('href') === activeId);
          });
        });
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: 0 }
    );
    observedSections.forEach(function (section) {
      observer.observe(section);
    });
  }
})();
