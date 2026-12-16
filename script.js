// 1. Sticky header state
const header = document.getElementById('header');
window.addEventListener('scroll', () => {
  header.classList.toggle('scrolled', window.scrollY > 30);
}, { passive: true });

// 2. Scroll reveal via IntersectionObserver
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

// 3. Portfolio category filter
const filterButtons = document.querySelectorAll('.filter-btn');
const cards = document.querySelectorAll('.card');

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    filterButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const category = btn.dataset.filter;

    cards.forEach((card) => {
      const match = category === 'all' || card.dataset.category === category;
      card.classList.toggle('hidden', !match);
    });
  });
});

// 4. Form submission feedback
const form = document.getElementById('orderForm');
const status = document.getElementById('formStatus');

if (form) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.name.value.trim();
    status.textContent = `Спасибо, ${name}! Заявка принята — Екатерина свяжется с вами в ближайшее время.`;
    form.reset();
  });
}

// =========================================
// 5. 360 Spin Viewer (Canvas, Zero Inertia)
// =========================================
function createSpinViewer(container, options) {
  const {
    frameCount = 60,
    frameUrl = (i) => `img/frames/frame_${String(i).padStart(4, '0')}.webp`,
    
    // НАСТРОЙКА: Чем меньше число, тем "легче" крутится.
    // 4 = очень легкая прокрутка. 8 = средняя. 15 = тяжелая.
    sensitivity = 4, 
    
    hintText = 'Потяните ← →'
  } = options;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  container.appendChild(canvas);

  const hint = document.createElement('div');
  hint.className = 'spin-hint';
  hint.textContent = hintText;
  container.appendChild(hint);

  const frames = new Array(frameCount);
  let loaded = 0;
  let isReady = false;
  let pos = 0;
  let shown = -1;
  
  let dragging = false;
  let startPos = 0;
  let startX = 0;
  let everDragged = false;

  const wrap = (n) => ((n % frameCount) + frameCount) % frameCount;

  function render() {
    const i = wrap(Math.round(pos));
    if (i === shown) return;

    const img = frames[i];
    if (!img || !img.complete || img.naturalWidth === 0) return;

    shown = i;

    if (canvas.width !== img.naturalWidth) {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  }

  function loadFrames() {
    for (let i = 0; i < frameCount; i++) {
      const im = new Image();
      im.decoding = 'async';
      im.src = frameUrl(i);
      frames[i] = im;
      
      if (im.complete) {
        onFrameLoad(i);
      } else {
        im.onload = () => onFrameLoad(i);
        im.onerror = () => console.error('Не найден файл:', frameUrl(i));
      }
    }
  }

  function onFrameLoad(i) {
    loaded++;
    if (i === 0) {
      container.dataset.spinFirstFrame = 'true';
      render(); 
    }
    if (loaded === frameCount) isReady = true;
  }

  container.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !isReady) return;
    
    dragging = true;
    startX = e.clientX;
    startPos = pos;
    
    container.setPointerCapture(e.pointerId);
    container.classList.add('spin-dragging');
    
    if (!everDragged) {
      everDragged = true;
      container.dataset.spinDragged = 'true';
    }
  });

  container.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    
    // Вся магия прямого управления здесь:
    const dx = e.clientX - startX;
    
    // Позиция напрямую зависит от того, насколько далеко ушла мышь.
    // Никакой скорости, никакой инерции.
    pos = startPos - dx / sensitivity; 
    
    render();
  });

  const stopDrag = (e) => {
    if (!dragging) return;
    
    dragging = false;
    container.classList.remove('spin-dragging');
    
    if (e && e.pointerId) {
      try { container.releasePointerCapture(e.pointerId); } catch (_) {}
    }
    // Инерция отключена — картинка просто замирает на текущем кадре.
  };

  container.addEventListener('pointerup', stopDrag);
  container.addEventListener('pointercancel', stopDrag);
  container.addEventListener('dragstart', (e) => e.preventDefault());

  loadFrames();
}

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
  const viewers = document.querySelectorAll('.spin-viewer');
  if (viewers.length === 0) return;

  const lazyLoadObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const container = entry.target;
        const dir = container.dataset.framesDir || 'img/frames/';
        const basePath = dir.endsWith('/') ? dir : dir + '/';
        
        createSpinViewer(container, {
          frameCount: 60,
          frameUrl: (i) => `${basePath}frame_${String(i + 1).padStart(4, '0')}.webp`
        });

        observer.unobserve(container);
      }
    });
  }, { rootMargin: '500px' });

  viewers.forEach(viewer => {
    const dir = viewer.dataset.framesDir || '';
    const basePath = dir.endsWith('/') ? dir : dir + '/';
    
    if (dir.includes('main')) {
      createSpinViewer(viewer, {
        frameCount: 60,
        frameUrl: (i) => `${basePath}frame_${String(i + 1).padStart(4, '0')}.webp`
      });
    } else {
      lazyLoadObserver.observe(viewer);
    }
  });
});