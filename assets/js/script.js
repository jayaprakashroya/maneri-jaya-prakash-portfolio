(function() {
  const navLinks = document.querySelectorAll('[data-nav-link]');
  const pages = document.querySelectorAll('[data-page]');
  const sidebarBtn = document.querySelector('[data-sidebar-btn]');
  const sidebarMore = document.querySelector('.sidebar-info_more');
  const contactForm = document.getElementById('contactForm');
  const successMessage = document.querySelector('.form-message.success');
  const errorMessage = document.querySelector('.form-message.error');

  function showPage(name, updateHistory = true, shouldScroll = true) {
    if (!Array.from(pages).some(page => page.dataset.page === name)) return;
    pages.forEach(p => {
      const isCurrentPage = p.dataset.page === name;
      p.hidden = false;
      p.removeAttribute('hidden');
      p.classList.remove('is-hidden');
      if (isCurrentPage) {
        p.classList.add('active');
      } else {
        p.classList.remove('active');
      }
    });
    navLinks.forEach(btn => {
      const active = btn.dataset.navLink === name;
      btn.classList.toggle('active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    if (updateHistory && window.location.hash !== `#${name}`) {
      window.history.pushState({ page: name }, '', `#${name}`);
    }
    if (shouldScroll) {
      document.querySelector(`[data-page="${name}"]`).scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  navLinks.forEach(navButton => {
    navButton.addEventListener('click', event => {
      event.preventDefault();
      showPage(navButton.dataset.navLink);
    });
  });

  window.addEventListener('popstate', () => {
    const pageFromHash = window.location.hash.slice(1);
    showPage(pageFromHash || 'about', false);
  });

  if (sidebarBtn && sidebarMore) {
    sidebarBtn.addEventListener('click', () => sidebarMore.classList.toggle('is-hidden'));
    sidebarBtn.addEventListener('click', () => {
      const expanded = !sidebarMore.classList.contains('is-hidden');
      sidebarBtn.setAttribute('aria-expanded', String(expanded));
      const label = sidebarBtn.querySelector('span');
      if (label) label.textContent = expanded ? 'Hide Contacts' : 'Show Contacts';
    });
  }

  const githubEvents = document.querySelector('[data-github-events]');
  const githubStatus = document.querySelector('[data-github-status]');
  const githubGraph = document.querySelector('.github-contribution-graph');
  const githubGraphFallback = document.querySelector('.github-graph-fallback');
  const githubRepoCount = document.querySelector('[data-github-repos]');
  const githubPushCount = document.querySelector('[data-github-pushes]');
  const githubLatestPush = document.querySelector('[data-github-latest]');

  function timeSince(dateString) {
    const elapsed = Math.max(0, Date.now() - new Date(dateString).getTime());
    const minutes = Math.floor(elapsed / 60000);
    if (minutes < 60) return `${Math.max(1, minutes)} min ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
    return new Date(dateString).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  function renderGithubEvent(event) {
    const repoUrl = `https://github.com/${event.repo.name}`;
    const commits = event.payload && Array.isArray(event.payload.commits) ? event.payload.commits : [];
    const commitMessage = commits[0] && commits[0].message;
    const row = document.createElement('li');
    row.className = 'github-event';

    const glyph = document.createElement('span');
    glyph.className = 'event-glyph';
    glyph.setAttribute('aria-hidden', 'true');
    glyph.textContent = '↗';

    const copy = document.createElement('span');
    copy.className = 'github-event-copy';
    const title = document.createElement('b');
    title.textContent = typeof commitMessage === 'string' && commitMessage.trim()
      ? commitMessage.split('\n')[0]
      : `Pushed updates to ${event.repo.name.split('/').pop()}`;
    const detail = document.createElement('span');
    const repositoryLink = document.createElement('a');
    repositoryLink.href = repoUrl;
    repositoryLink.target = '_blank';
    repositoryLink.rel = 'noopener noreferrer';
    repositoryLink.textContent = event.repo.name.split('/').pop();
    detail.append('Repository: ', repositoryLink);
    copy.append(title, detail);

    const time = document.createElement('time');
    time.className = 'github-event-time';
    time.dateTime = event.created_at;
    time.textContent = timeSince(event.created_at);

    row.append(glyph, copy, time);
    return row;
  }

  if (githubGraph && githubGraphFallback) {
    githubGraph.addEventListener('error', () => {
      githubGraph.hidden = true;
      githubGraphFallback.hidden = false;
    }, { once: true });
  }

  if (githubEvents && githubStatus) {
    fetch('https://api.github.com/users/jayaprakashroya', {
      headers: { Accept: 'application/vnd.github+json' }
    })
      .then(response => {
        if (!response.ok) throw new Error('GitHub profile is unavailable');
        return response.json();
      })
      .then(profile => {
        if (githubRepoCount && Number.isFinite(profile.public_repos)) {
          githubRepoCount.textContent = profile.public_repos.toLocaleString();
        }
      })
      .catch(() => {
        if (githubRepoCount) githubRepoCount.textContent = '—';
      });

    fetch('https://api.github.com/users/jayaprakashroya/events/public?per_page=30', {
      headers: { Accept: 'application/vnd.github+json' }
    })
      .then(response => {
        if (!response.ok) throw new Error('GitHub activity is unavailable');
        return response.json();
      })
      .then(events => {
        const pushes = events.filter(event => event.type === 'PushEvent').slice(0, 4);
        const allPushes = events.filter(event => event.type === 'PushEvent');
        if (githubPushCount) githubPushCount.textContent = allPushes.length.toLocaleString();
        if (githubLatestPush) githubLatestPush.textContent = allPushes[0]
          ? timeSince(allPushes[0].created_at)
          : 'No recent pushes';
        githubEvents.replaceChildren();
        if (pushes.length === 0) {
          githubEvents.innerHTML = '<li class="github-event-placeholder"><span class="event-glyph">✓</span><span>No recent public pushes. Visit the profile for repositories and activity.</span></li>';
          githubStatus.textContent = 'Profile is up to date';
          return;
        }
        pushes.forEach(event => githubEvents.appendChild(renderGithubEvent(event)));
        githubStatus.textContent = 'Fetched just now';
      })
      .catch(() => {
        githubEvents.innerHTML = '<li class="github-event-placeholder"><span class="event-glyph">↗</span><span>Recent activity could not load right now. Visit the GitHub profile to view updates.</span></li>';
        githubStatus.textContent = 'Activity feed unavailable';
      });
  }

  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (successMessage) successMessage.style.display = 'none';
      if (errorMessage) errorMessage.style.display = 'none';

      const submitButton = contactForm.querySelector('[type="submit"]');
      const originalButtonText = submitButton ? submitButton.innerHTML : '';
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = 'Sending…';
      }

      const formData = new FormData(contactForm);
      const subject = formData.get('subject') || 'Portfolio contact';
      formData.set('_subject', subject);
      try {
        const response = await fetch(contactForm.action, {
          method: 'POST',
          body: formData,
          headers: { Accept: 'application/json' }
        });
        if (!response.ok) throw new Error('Formspree rejected the submission');
        if (successMessage) {
          successMessage.style.display = 'block';
          contactForm.reset();
        }
      } catch (error) {
        console.error('Message could not be sent through Formspree:', error);
        if (errorMessage) {
          errorMessage.replaceChildren(
            document.createTextNode('Automatic sending failed. Email me directly instead: ')
          );
          const directEmail = document.createElement('a');
          directEmail.href = `mailto:manerijayaprakash@gmail.com?${new URLSearchParams({
            subject,
            body: `From: ${formData.get('name')} (${formData.get('email')})\n\n${formData.get('message')}`
          })}`;
          directEmail.textContent = 'open your email app';
          errorMessage.append(directEmail);
          errorMessage.style.display = 'block';
        }
      } finally {
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.innerHTML = originalButtonText;
        }
      }
    });
  }

  const canUsePointerEffects = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (canUsePointerEffects) {
    document.querySelectorAll('.project-item').forEach(card => {
      card.addEventListener('pointermove', event => {
        const bounds = card.getBoundingClientRect();
        card.style.setProperty('--mouse-x', `${event.clientX - bounds.left}px`);
        card.style.setProperty('--mouse-y', `${event.clientY - bounds.top}px`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--mouse-x', '50%');
        card.style.setProperty('--mouse-y', '50%');
      });
    });

    document.querySelectorAll('[data-magnetic], .hero-socials a[href^="https://www.linkedin.com"], .hero-socials a[href="https://github.com/jayaprakashroya"]').forEach(button => {
      button.dataset.magnetic = '';
      button.addEventListener('pointermove', event => {
        const bounds = button.getBoundingClientRect();
        const offsetX = (event.clientX - (bounds.left + bounds.width / 2)) * 0.22;
        const offsetY = (event.clientY - (bounds.top + bounds.height / 2)) * 0.22;
        button.style.setProperty('--magnetic-x', `${Math.max(-10, Math.min(10, offsetX))}px`);
        button.style.setProperty('--magnetic-y', `${Math.max(-10, Math.min(10, offsetY))}px`);
      });
      button.addEventListener('pointerleave', () => {
        button.style.setProperty('--magnetic-x', '0px');
        button.style.setProperty('--magnetic-y', '0px');
      });
    });
  }

  const filterBar = document.querySelector('.project-filters');
  if (filterBar) {
    const filterButtons = Array.from(filterBar.querySelectorAll('[data-project-filter]'));
    const filterPill = filterBar.querySelector('.project-filter-pill');
    const projectCards = document.querySelectorAll('[data-project-category]');

    function moveFilterPill(button) {
      if (!filterPill || !button) return;
      const widestButton = Math.max(...filterButtons.map(filterButton => filterButton.offsetWidth));
      if (!widestButton) return;
      filterPill.style.width = `${widestButton}px`;
      filterPill.style.transform = `translateX(${button.offsetLeft}px) scaleX(${button.offsetWidth / widestButton})`;
    }

    filterButtons.forEach(button => {
      button.addEventListener('click', () => {
        const selectedCategory = button.dataset.projectFilter;
        filterButtons.forEach(filterButton => {
          const selected = filterButton === button;
          filterButton.classList.toggle('active', selected);
          filterButton.setAttribute('aria-pressed', String(selected));
        });
        projectCards.forEach(card => {
          const categories = card.dataset.projectCategory.split(/\s+/);
          card.hidden = selectedCategory !== 'all' && !categories.includes(selectedCategory);
        });
        moveFilterPill(button);
      });
    });

    const activeFilter = filterButtons.find(button => button.classList.contains('active'));
    moveFilterPill(activeFilter);
    window.addEventListener('resize', () => moveFilterPill(filterButtons.find(button => button.classList.contains('active'))), { passive: true });
  }

  document.querySelectorAll('[data-copy-email]').forEach(button => {
    const email = button.dataset.copyEmail;
    const originalLabel = button.textContent.trim();
    let resetTimer;
    button.addEventListener('click', async () => {
      window.clearTimeout(resetTimer);
      try {
        await navigator.clipboard.writeText(email);
        button.textContent = 'Copied ✓';
        button.classList.add('is-copied');
        button.setAttribute('aria-label', 'Email address copied');
      } catch (error) {
        button.textContent = 'Copy unavailable';
        button.classList.remove('is-copied');
        button.setAttribute('aria-label', 'Could not copy email address');
      }
      resetTimer = window.setTimeout(() => {
        button.textContent = originalLabel;
        button.classList.remove('is-copied');
        button.setAttribute('aria-label', 'Copy email address');
      }, 2000);
    });
  });

  const revealTargets = document.querySelectorAll(
    'article[data-page] > header:not(.hero-header), article[data-page] > section, .project-item, .service-item, .skills-card, .timeline-item, .edu-card, .certification-card, .contact-item'
  );
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -32px 0px' });

    revealTargets.forEach((element, index) => {
      element.classList.add('scroll-reveal');
      element.style.setProperty('--reveal-delay', `${(index % 4) * 55}ms`);
      revealObserver.observe(element);
    });
  }

  const initialPage = window.location.hash.slice(1) || 'about';
  showPage(initialPage, false, false);
})();
// --- Project modal handlers ---
(function() {
  const modalContainer = document.querySelector('[data-modal-container]');
  const modalClose = document.querySelector('[data-modal-close-btn]');
  const modalImg = document.querySelector('[data-modal-img]');
  const modalTitle = document.querySelector('[data-modal-title]');
  const modalText = document.querySelector('[data-modal-text]');
  const overlay = document.querySelector('[data-overlay]');

  if (!modalContainer) return;

  const projects = {
    smartslot: {
      title: 'SmartSlot — AI-Powered Smart Car Parking System',
      img: './assets/images/project1.jpg',
      text: `A Django-based intelligent parking management system using YOLOv8 for real-time vehicle detection, parking occupancy tracking, license plate recognition, and analytics. Tech: Python, Django, YOLOv8, OpenCV, PostgreSQL, Docker.`
    },
    docspot: {
      title: 'DocSpot — Appointment Booking Platform',
      img: './assets/images/project2.jpg',
      text: `A production-ready MERN application for online doctor appointment booking with role-based access, slot validation, admin analytics, and secure authentication. Tech: React, Node.js, Express, MongoDB, JWT.`
    },
    portfolio: {
      title: 'Portfolio Website',
      img: './assets/images/project3.jpg',
      text: `Responsive portfolio showcasing projects, skills, and achievements. Built with HTML, CSS, JavaScript and enhanced with accessibility and smooth interactions.`
    }
  };

  function openModal(projectKey) {
    const data = projects[projectKey];
    if (!data) return;
    modalTitle.textContent = data.title;
    modalText.textContent = data.text;
    if (modalImg) {
      modalImg.src = data.img;
      modalImg.alt = data.title;
      modalImg.style.display = data.img ? 'block' : 'none';
    }
    modalContainer.classList.remove('is-hidden');
  }

  function closeModal() {
    modalContainer.classList.add('is-hidden');
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-learn');
    if (btn) {
      const key = btn.dataset.project;
      e.preventDefault();
      openModal(key);
    }
  });

  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (overlay) overlay.addEventListener('click', closeModal);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

})();