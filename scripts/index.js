
    document.getElementById('copyrightYear').textContent = new Date().getFullYear();
    // A lightweight star field; stops when paused, off-screen or in a hidden tab.
    (function () {
      var scene = document.getElementById('spaceScene'), canvas = document.getElementById('spaceStars');
      var ctx = canvas.getContext('2d'); if (!ctx) return;
      var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
      var paused = reduced.matches, visible = true, frame = 0, last = 0, elapsed = 0;
      var width = 0, height = 0, stars = [];
      var seed = 91;
      function random() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
      function draw() {
        ctx.clearRect(0, 0, width, height);
        stars.forEach(function (star) {
          var x = (star.x * width + elapsed * star.speed) % width;
          var alpha = .35 + .35 * (1 + Math.sin(elapsed * .7 + star.phase)) / 2;
          ctx.beginPath(); ctx.arc(x, star.y * height, star.radius, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(' + star.color + ',' + alpha + ')'; ctx.fill();
        });
      }
      function animate(now) {
        if (last) elapsed += Math.min((now - last) / 1000, .1);
        last = now; draw(); frame = requestAnimationFrame(animate);
      }
      function sync() {
        if (frame) cancelAnimationFrame(frame);
        frame = 0; last = 0;
        if (!paused && visible && !document.hidden) frame = requestAnimationFrame(animate);
        else draw();
      }
      function resize() {
        width = scene.clientWidth; height = scene.clientHeight;
        var ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        seed = 91;
        stars = Array.from({ length: Math.min(170, Math.max(45, Math.round(width * height / 6500))) }, function () {
          return { x: random(), y: random(), radius: .5 + random() * 1.1, phase: random() * Math.PI * 2, speed: .7 + random() * 1.6, color: random() > .85 ? '255,207,143' : '213,229,255' };
        });
        draw();
      }
      reduced.addEventListener('change', function () { paused = reduced.matches; sync(); });
      document.addEventListener('visibilitychange', sync);
      new ResizeObserver(resize).observe(scene);
      new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; sync(); }).observe(scene);
      resize(); sync();
    })();

    // Package prices are rendered on the server from the admin settings.

    // Projects slider: arrows, dots and swipe
    (async function () {
      var track = document.getElementById('track'); if (!track) return;
      var message = document.getElementById('projectMessage');
      try {
        var response = await fetch('/api/projects', { cache: 'no-store' });
        if (!response.ok) throw new Error('Projects unavailable');
        var data = await response.json();
        if (!Array.isArray(data.projects)) throw new Error('Invalid projects');
        var templates = document.getElementById('projectTemplates').content;
        track.replaceChildren();
        data.projects.forEach(function (project) {
          var url; try { url = new URL(project.url); } catch (e) { return; }
          if (!['http:', 'https:'].includes(url.protocol)) return;
          if (!['demo', 'live'].includes(project.status)) return;
          var template = Array.from(templates.querySelectorAll('.project')).find(function (card) { return card.dataset.projectId === project.id || card.getAttribute('href') === url.href; });
          var card = template ? template.cloneNode(true) : document.createElement('a');
          card.className = 'project'; card.href = url.href; card.target = '_blank'; card.rel = 'noopener';
          if (!template) {
            var info = document.createElement('div'); info.className = 'info';
            info.innerHTML = '<p class="tag"></p><h3></h3><span class="go"></span>';
            card.appendChild(info); card.style.gridTemplateColumns = '1fr';
          }
          card.querySelector('h3').textContent = project.name;
          var statusLabel = document.createElement('p');
          statusLabel.textContent = project.status === 'demo' ? 'Demonstration concept — not a commissioned client website' : 'Live website';
          statusLabel.style.cssText = 'font-weight:600;font-size:.85rem;color:#0f2a4a';
          card.querySelector('.info').prepend(statusLabel);
          card.querySelector('.go').textContent = 'Visit the website →';
          track.appendChild(card);
        });
        if (!track.children.length) {
          message.textContent = 'New projects coming soon.'; track.appendChild(message);
        }
      } catch (error) {
        message.textContent = 'Projects are temporarily unavailable. Please check back soon.';
        return;
      }
      var slides = track.querySelectorAll('.project'), dots = document.getElementById('dots');
      var prev = document.getElementById('prevP'), next = document.getElementById('nextP');
      if (slides.length < 2) { document.querySelector('.slider-nav').style.display = 'none'; return; }
      document.querySelector('.slider-nav').hidden = false;
      dots.innerHTML = Array.prototype.map.call(slides, function (_, i) { return '<button aria-label="Project ' + (i + 1) + '"></button>'; }).join('');
      function index() { return Math.round(track.scrollLeft / track.clientWidth); }
      function go(i) { track.scrollTo({ left: i * (slides[0].offsetWidth + 18), behavior: 'smooth' }); }
      function update() {
        var i = Math.min(slides.length - 1, Math.round(track.scrollLeft / (slides[0].offsetWidth + 18)));
        dots.querySelectorAll('button').forEach(function (d, j) { d.classList.toggle('on', j === i); });
        prev.disabled = i === 0; next.disabled = i === slides.length - 1;
      }
      prev.onclick = function () { go(Math.max(0, Math.round(track.scrollLeft / (slides[0].offsetWidth + 18)) - 1)); };
      next.onclick = function () { go(Math.min(slides.length - 1, Math.round(track.scrollLeft / (slides[0].offsetWidth + 18)) + 1)); };
      dots.onclick = function (e) { var b = e.target.closest('button'); if (b) go(Array.prototype.indexOf.call(dots.children, b)); };
      track.addEventListener('scroll', function () { window.requestAnimationFrame(update); }, { passive: true });
      window.addEventListener('resize', update);
      var slider = document.getElementById('slider');
      var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
      var paused = motion.matches, hovered = false, focused = false, inView = false, timer;
      function currentIndex() {
        return Math.min(slides.length - 1, Math.round(track.scrollLeft / (slides[0].offsetWidth + 18)));
      }
      function schedule() {
        clearTimeout(timer);
        if (paused || hovered || focused || !inView || document.hidden) return;
        timer = setTimeout(function () { go((currentIndex() + 1) % slides.length); schedule(); }, 5000);
      }
      slider.addEventListener('mouseenter', function () { hovered = true; schedule(); });
      slider.addEventListener('mouseleave', function () { hovered = false; schedule(); });
      slider.addEventListener('focusin', function () { focused = true; schedule(); });
      slider.addEventListener('focusout', function (event) { focused = slider.contains(event.relatedTarget); schedule(); });
      slider.addEventListener('pointerdown', schedule, { passive: true });
      slider.addEventListener('pointerup', schedule, { passive: true });
      slider.addEventListener('click', schedule);
      track.addEventListener('wheel', schedule, { passive: true });
      document.addEventListener('visibilitychange', schedule);
      motion.addEventListener('change', function () { paused = motion.matches; schedule(); });
      new IntersectionObserver(function (entries) { inView = entries[0].isIntersecting; schedule(); }, { threshold: .25 }).observe(slider);
      update();
    })();
  