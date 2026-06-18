// ── Dark mode toggle ────────────────────────────────────────
const html = document.documentElement;
const toggleBtn = document.getElementById('theme-toggle');
const icon = toggleBtn.querySelector('.theme-icon');

const saved = localStorage.getItem('theme') || 'light';
html.setAttribute('data-theme', saved);
icon.textContent = saved === 'dark' ? '☀' : '☾';

toggleBtn.addEventListener('click', () => {
  const isDark = html.getAttribute('data-theme') === 'dark';
  const next = isDark ? 'light' : 'dark';
  html.setAttribute('data-theme', next);
  icon.textContent = next === 'dark' ? '☀' : '☾';
  localStorage.setItem('theme', next);
});

// ── Posts manifest ───────────────────────────────────────────
const POSTS = [
  {
    num: '01',
    file: 'posts/01-why-i-started.md',
    date: 'Nov 2024',
    title: 'Why I Started: The Threat Hunting Problem',
    excerpt: 'I spent 14 years making data move reliably. Then I asked: what if the data itself is the threat?'
  },
  {
    num: '02',
    file: 'posts/02-etbert-reproducibility.md',
    date: 'Dec 2024',
    title: 'I Tried to Reproduce a 97% Accuracy Paper',
    excerpt: 'Masking 5 token positions dropped accuracy by 26 points. The model wasn\'t classifying encrypted traffic — it was reading server IPs.'
  },
  {
    num: '03',
    file: 'posts/03-cic-ids2017-dataset.md',
    date: 'Jan 2025',
    title: 'Building the Dataset: CIC-IDS2017 and the NAT Bug',
    excerpt: 'Zero attack packets. For two hours. The CIC documentation lists the wrong attacker IP.'
  },
  {
    num: '04',
    file: 'posts/04-binary-classification.md',
    date: 'Feb 2025',
    title: 'Binary Classification: 99.87% and Why I Was Suspicious',
    excerpt: 'High accuracy should make you nervous. Here\'s what the zero-shot transfer experiments revealed.'
  },
  {
    num: '05',
    file: 'posts/05-multiclass-expansion.md',
    date: 'Mar 2025',
    title: 'Multi-Class Expansion: When 22 Training Samples Isn\'t a Class',
    excerpt: '3-class: macro F1 = 1.000. 4-class: 0.733. The difference was 22 training samples.'
  },
  {
    num: '06',
    file: 'posts/06-explainability.md',
    date: 'May 2025',
    title: 'Explainability: What Is the Model Actually Reading?',
    excerpt: 'Without named features, how do you explain a raw-byte classifier? Integrated Gradients and Attention Rollout.'
  }
];

// ── Fetch markdown helper ────────────────────────────────────
async function fetchMd(path) {
  const r = await fetch(path);
  if (!r.ok) throw new Error(r.status);
  return r.text();
}

function render(md) {
  return marked.parse(md, { gfm: true, breaks: false });
}

// ── Load sections ────────────────────────────────────────────
async function loadSection(mdFile, elId) {
  const el = document.getElementById(elId);
  try {
    el.innerHTML = render(await fetchMd(mdFile));
  } catch {
    el.innerHTML = '<p style="color:var(--text-faint)">Content not found.</p>';
  }
}

// ── Build posts list ─────────────────────────────────────────
function buildPosts() {
  const container = document.getElementById('posts-list');
  container.innerHTML = `<div class="post-list">${
    POSTS.map(p => `
      <div class="post-row" data-file="${p.file}" tabindex="0" role="button"
           aria-label="Read: ${p.title}">
        <div class="post-num">${p.num}</div>
        <div>
          <div class="post-title">${p.title}</div>
          <div class="post-excerpt">${p.excerpt}</div>
        </div>
        <div class="post-date">${p.date}</div>
      </div>
    `).join('')
  }</div>`;

  container.querySelectorAll('.post-row').forEach(row => {
    const open = () => openPost(row.dataset.file);
    row.addEventListener('click', open);
    row.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
    });
  });
}

// ── Post overlay ─────────────────────────────────────────────
const overlay = document.getElementById('overlay');
const overlayBody = document.getElementById('overlay-body');

async function openPost(file) {
  overlay.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  overlayBody.innerHTML = '<p style="color:var(--text-faint);padding:32px 0">Loading…</p>';
  try {
    overlayBody.innerHTML = render(await fetchMd(file));
    overlay.scrollTop = 0;
  } catch {
    overlayBody.innerHTML = '<p style="color:red">Failed to load. Try refreshing.</p>';
  }
}

function closeOverlay() {
  overlay.classList.add('hidden');
  document.body.style.overflow = '';
}

document.getElementById('overlay-close').addEventListener('click', closeOverlay);
overlay.querySelector('.overlay-backdrop').addEventListener('click', closeOverlay);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeOverlay(); });

// ── Init ─────────────────────────────────────────────────────
loadSection('about.md',    'about-body');
loadSection('projects.md', 'projects-body');
loadSection('resume.md',   'resume-body');
buildPosts();
