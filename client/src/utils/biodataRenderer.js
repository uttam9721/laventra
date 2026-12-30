export const BIODATA_WIDTH = 1240;
export const BIODATA_HEIGHT = 1754;
export const BIODATA_STORAGE_KEY = 'laventra_biodata_draft_v1';

export const BIODATA_THEMES = [
  {
    id: 'rajwada',
    name: 'Traditional',
    desc: 'Traditional · Cream, gold & maroon',
    short: 'Cream & maroon',
    bg: '#f8f0df',
    ink: '#3d2925',
    head: '#84283a',
    accent: '#b28a42',
  },
  {
    id: 'gulmohar',
    name: 'Floral',
    desc: 'Floral · Pastel pink & botanical',
    short: 'Pastel floral',
    bg: '#fff5f4',
    ink: '#422e35',
    head: '#a84765',
    accent: '#78977d',
  },
  {
    id: 'sapphire',
    name: 'Modern',
    desc: 'Modern · Deep teal sidebar',
    short: 'Teal sidebar',
    bg: '#fffefa',
    ink: '#283b3f',
    head: '#15556a',
    accent: '#d1a766',
  },
  {
    id: 'ivory',
    name: 'Minimalist',
    desc: 'Minimalist · Clean white & charcoal',
    short: 'Clean minimalist',
    bg: '#ffffff',
    ink: '#292b2b',
    head: '#363a37',
    accent: '#9d9a8a',
  },
  {
    id: 'nawab',
    name: 'Royal',
    desc: 'Royal · Emerald green & gold',
    short: 'Royal emerald',
    bg: '#123c39',
    ink: '#f5efe0',
    head: '#e3c27a',
    accent: '#dfbd78',
  },
];

export const BIODATA_SAMPLE = {
  name: 'Aarav Sharma',
  prayer: '॥ श्री गणेशाय नमः ॥',
  dob: '1998-03-14',
  time: '06:45',
  birthplace: 'Jaipur, Rajasthan',
  height: '5′ 10″',
  religion: 'Hindu',
  caste: 'Brahmin',
  gotra: 'Kashyap',
  manglik: 'No',
  diet: 'Vegetarian',
  status: 'Never married',
  hobbies: 'Travel, cricket, music',
  about:
    'A calm, family-oriented person who values honesty, kindness and meaningful relationships.',
  education: 'B.Tech (Computer Science)',
  occupation: 'Software Engineer',
  company: 'Private IT company',
  income: '₹12 LPA',
  father: 'Rajesh Sharma',
  fatherJob: 'Bank Manager',
  mother: 'Sunita Sharma',
  motherJob: 'Homemaker',
  siblings: 'One younger sister',
  native: 'Jaipur, Rajasthan',
  phone: '+91 98765 43210',
  email: 'aarav@example.com',
  address: 'Vaishali Nagar, Jaipur, Rajasthan',
};

export const BIODATA_GROUPS = [
  {
    title: 'Personal details',
    fields: [
      { key: 'name', label: 'Full name', type: 'text', placeholder: 'e.g. Aarav Sharma', wide: true, max: 64 },
      { key: 'prayer', label: 'Heading / blessing', type: 'text', placeholder: 'e.g. ॥ श्री गणेशाय नमः ॥', wide: true, max: 70 },
      { key: 'dob', label: 'Date of birth', type: 'date' },
      { key: 'time', label: 'Time of birth', type: 'time' },
      { key: 'birthplace', label: 'Birthplace', type: 'text', placeholder: 'e.g. Jaipur, Rajasthan' },
      { key: 'height', label: 'Height', type: 'text', placeholder: 'e.g. 5′ 10″' },
      { key: 'religion', label: 'Religion', type: 'text', placeholder: 'e.g. Hindu' },
      { key: 'caste', label: 'Caste / community', type: 'text', placeholder: 'e.g. Brahmin (Optional)' },
      { key: 'gotra', label: 'Gotra', type: 'text', placeholder: 'e.g. Kashyap (Optional)' },
      { key: 'manglik', label: 'Manglik status', type: 'select', placeholder: 'Select manglik status', options: ['', 'Yes', 'No', 'Partial', 'Not applicable'] },
      { key: 'diet', label: 'Diet', type: 'select', placeholder: 'Select diet', options: ['', 'Vegetarian', 'Non-vegetarian', 'Eggetarian', 'Vegan', 'Jain', 'Other'] },
      { key: 'status', label: 'Marital status', type: 'select', placeholder: 'Select marital status', options: ['', 'Never married', 'Divorced', 'Widowed', 'Separated', 'Other'] },
      { key: 'hobbies', label: 'Hobbies & interests', type: 'text', placeholder: 'e.g. Travel, reading, music', wide: true, max: 120 },
      { key: 'about', label: 'About me', type: 'textarea', placeholder: 'Write a short note about yourself and your values', wide: true, max: 300 },
    ],
  },
  {
    title: 'Education & career',
    fields: [
      { key: 'education', label: 'Qualification', type: 'text', placeholder: 'e.g. B.Tech / MBA' },
      { key: 'occupation', label: 'Occupation', type: 'text', placeholder: 'e.g. Software Engineer' },
      { key: 'company', label: 'Company / business', type: 'text', placeholder: 'e.g. Infosys / Own Business' },
      { key: 'income', label: 'Annual income', type: 'text', placeholder: 'e.g. ₹12 LPA' },
    ],
  },
  {
    title: 'Family details',
    fields: [
      { key: 'father', label: "Father's name", type: 'text', placeholder: 'e.g. Rajesh Sharma' },
      { key: 'fatherJob', label: "Father's occupation", type: 'text', placeholder: 'e.g. Bank Manager' },
      { key: 'mother', label: "Mother's name", type: 'text', placeholder: 'e.g. Sunita Sharma' },
      { key: 'motherJob', label: "Mother's occupation", type: 'text', placeholder: 'e.g. Homemaker' },
      { key: 'siblings', label: 'Siblings', type: 'text', placeholder: 'e.g. One younger sister' },
      { key: 'native', label: 'Native place', type: 'text', placeholder: 'e.g. Jaipur, Rajasthan' },
    ],
  },
  {
    title: 'Contact details',
    fields: [
      { key: 'phone', label: 'Mobile number', type: 'tel', placeholder: 'e.g. +91 98765 43210' },
      { key: 'email', label: 'Email address', type: 'email', placeholder: 'e.g. name@example.com' },
      { key: 'address', label: 'Address', type: 'textarea', placeholder: 'e.g. Vaishali Nagar, Jaipur, Rajasthan', wide: true, max: 180 },
    ],
  },
];

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'Arial, "Noto Sans Devanagari", sans-serif';

function setFont(c, size, weight = '400', family = SANS) {
  c.font = `${weight} ${size}px ${family}`;
}

function drawText(c, str, x, y, size, color, weight = '400', family = SANS, align = 'left') {
  c.fillStyle = color;
  setFont(c, size, weight, family);
  c.textAlign = align;
  c.textBaseline = 'top';
  c.fillText(String(str), x, y);
}

function drawLine(c, x, y, x2, y2, color, width = 1) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x2, y2);
  c.stroke();
}

function drawStrokeRect(c, x, y, w, h, color, width = 2) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.strokeRect(x, y, w, h);
}

function wrapLines(c, str, max, limit = Infinity) {
  let arr = [];
  for (const p of String(str ?? '').split('\n')) {
    let row = '';
    for (const word of p.split(/\s+/)) {
      if (!word) continue;
      const test = row ? `${row} ${word}` : word;
      if (c.measureText(test).width <= max) {
        row = test;
        continue;
      }
      if (row) {
        arr.push(row);
      }
      let part = '';
      for (const ch of word) {
        if (part && c.measureText(part + ch).width > max) {
          arr.push(part);
          part = ch;
        } else {
          part += ch;
        }
      }
      row = part;
    }
    if (row || !p) arr.push(row);
  }
  if (arr.length > limit) {
    arr = arr.slice(0, limit);
    let last = arr[limit - 1];
    while (last && c.measureText(`${last}…`).width > max) {
      last = last.slice(0, -1);
    }
    arr[limit - 1] = `${last}…`;
  }
  return arr;
}

function drawWrapped(
  c,
  str,
  x,
  y,
  max,
  size,
  color,
  { weight = '400', family = SANS, leading = 1.32, limit = Infinity, align = 'left' } = {}
) {
  setFont(c, size, weight, family);
  const rows = wrapLines(c, str, max, limit);
  rows.forEach((v, i) => drawText(c, v, x, y + i * size * leading, size, color, weight, family, align));
  return rows.length * size * leading;
}

function formatDate(v) {
  if (!v) return '';
  const [y, m, d] = v.split('-').map(Number);
  if (!y || !m || !d) return v;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function formatTime(v) {
  if (!v) return '';
  const [h, m] = v.split(':').map(Number);
  if (!Number.isFinite(h)) return v;
  return `${h % 12 || 12}:${String(m || 0).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

function buildSections(d) {
  return {
    personal: {
      title: 'Personal details',
      rows: [
        ['Date of birth', formatDate(d.dob)],
        ['Time of birth', formatTime(d.time)],
        ['Birthplace', d.birthplace],
        ['Height', d.height],
        ['Religion / caste', [d.religion, d.caste].filter(Boolean).join(', ')],
        ['Gotra', d.gotra],
        ['Manglik', d.manglik],
        ['Diet', d.diet],
        ['Marital status', d.status],
        ['Hobbies', d.hobbies],
      ],
    },
    about: { title: 'About me', paragraph: d.about },
    career: {
      title: 'Education & career',
      rows: [
        ['Qualification', d.education],
        ['Occupation', d.occupation],
        ['Company', d.company],
        ['Annual income', d.income],
      ],
    },
    family: {
      title: 'Family details',
      rows: [
        ["Father's name", d.father],
        ["Father's occupation", d.fatherJob],
        ["Mother's name", d.mother],
        ["Mother's occupation", d.motherJob],
        ['Siblings', d.siblings],
        ['Native place', d.native],
      ],
    },
    contact: {
      title: 'Contact details',
      rows: [
        ['Mobile number', d.phone],
        ['Email', d.email],
        ['Address', d.address],
      ],
    },
  };
}

function hasContent(s, hide) {
  return !hide || (s.rows ? s.rows.some((x) => String(x[1] || '').trim()) : String(s.paragraph || '').trim());
}

function paintSection(c, s, x, y, w, t, style = {}, measure = false) {
  const hide = style.hide ?? true;
  if (!hasContent(s, hide)) return y;
  const sz = style.size || 23;
  const head = style.heading || 31;
  const leading = style.leading || 1.33;
  const gap = style.gap || 35;
  const headingColor = style.head || t.head;
  const ink = style.ink || t.ink;
  const labelColor = style.label || ink;

  if (!measure) {
    drawText(c, s.title, x, y, head, headingColor, '700', SERIF);
    drawLine(c, x, y + head + 8, x + Math.min(78, w), y + head + 8, t.accent, 2.5);
  }
  let curY = y + head + 22;

  if (s.rows) {
    const keyW = style.keyW || Math.min(w * 0.43, 225);
    for (let [k, v] of s.rows) {
      v = String(v || '').trim();
      if (hide && !v) continue;
      v = v || '—';
      setFont(c, sz, '600');
      const a = wrapLines(c, k, keyW - 14);
      setFont(c, sz, '400');
      const b = wrapLines(c, v, w - keyW);
      const h = Math.max(a.length, b.length) * sz * leading;
      if (!measure) {
        a.forEach((r, i) => drawText(c, r, x, curY + i * sz * leading, sz, labelColor, '600'));
        b.forEach((r, i) => drawText(c, r, x + keyW, curY + i * sz * leading, sz, ink));
      }
      curY += h + 5;
    }
  } else {
    setFont(c, sz, '400');
    const rows = wrapLines(c, s.paragraph || '—', w);
    if (!measure) {
      rows.forEach((r, i) => drawText(c, r, x, curY + i * sz * leading, sz, ink));
    }
    curY += rows.length * sz * leading;
  }
  return curY + gap;
}

function drawBlocks(c, list, x, y, w, maxHeight, t, style = {}) {
  const total = list.reduce((p, s) => paintSection(c, s, x, p, w, t, style, true), y) - y;
  const scale = Math.min(1, maxHeight / Math.max(1, total));
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  let current = 0;
  for (const s of list) {
    current = paintSection(c, s, 0, current, w / scale, t, style);
  }
  c.restore();
}

function drawNameLine(c, name, x, y, max, t, size = 61, align = 'left') {
  const v = name?.trim() || 'Your name';
  let curSize = size;
  setFont(c, curSize, '700', SERIF);
  while (c.measureText(v).width > max && curSize > 25) {
    curSize -= 1;
    setFont(c, curSize, '700', SERIF);
  }
  const wrapped = wrapLines(c, v, max, 2);
  wrapped.forEach((r, i) =>
    drawText(c, r, x, y + i * (curSize * 1.08), curSize, t.head, '700', SERIF, align)
  );
  return curSize * 1.08 * wrapped.length;
}

function drawPrayer(c, d, t, x, y, max, on, align = 'center') {
  if (on && d.prayer) {
    drawWrapped(c, d.prayer, x, y, max, 25, t.head, {
      family: SANS,
      align,
      limit: 2,
      leading: 1.2,
    });
  }
}

function photoShape(c, x, y, w, h, shape) {
  c.beginPath();
  if (shape === 'circle') {
    c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else if (shape === 'arch') {
    c.moveTo(x, y + h);
    c.lineTo(x, y + w / 2);
    c.bezierCurveTo(x, y - w * 0.16, x + w, y - w * 0.16, x + w, y + w / 2);
    c.lineTo(x + w, y + h);
    c.closePath();
  } else {
    c.roundRect(x, y, w, h, shape === 'square' ? 2 : 15);
  }
}

function drawPortrait(c, x, y, w, h, t, img, shape = 'rounded') {
  c.save();
  photoShape(c, x, y, w, h, shape);
  c.clip();
  c.fillStyle =
    t.id === 'nawab'
      ? '#234a45'
      : t.id === 'sapphire'
        ? '#2a6271'
        : t.id === 'gulmohar'
          ? '#f0e1e3'
          : '#e8e2d6';
  c.fillRect(x, y, w, h);
  if (img) {
    const scale = Math.max(w / img.width, h / img.height);
    c.drawImage(
      img,
      x + (w - img.width * scale) / 2,
      y + (h - img.height * scale) / 2,
      img.width * scale,
      img.height * scale
    );
  } else {
    const cx = x + w / 2;
    const cy = y + h * 0.39;
    const rad = w * 0.12;
    c.strokeStyle = t.accent;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(cx, cy, rad, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.arc(cx, cy + rad * 2.2, w * 0.24, Math.PI, Math.PI * 2);
    c.stroke();
    drawText(c, 'PHOTO', cx, y + h * 0.71, 17, t.id === 'sapphire' ? '#e5c182' : t.accent, '600', SANS, 'center');
  }
  c.restore();
  photoShape(c, x, y, w, h, shape);
  c.strokeStyle = t.accent;
  c.lineWidth = 4;
  c.stroke();
}

function drawFloral(c, x, y, r, col, center, petals = 7, rotation = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(rotation);
  for (let k = 0; k < petals; k++) {
    c.rotate((Math.PI * 2) / petals);
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(0, -r * 0.52, r * 0.31, r * 0.63, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = center;
  c.beginPath();
  c.arc(0, 0, r * 0.23, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function drawSprig(c, x, y, scale, rot) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(scale, scale);
  c.strokeStyle = '#78977d';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(90, 75, 160, 5);
  c.stroke();
  for (let i = 1; i < 6; i++) {
    const a = i / 6;
    const lx = 160 * a;
    const ly = 55 * 4 * a * (1 - a) * 0.51;
    for (const s of [-1, 1]) {
      c.save();
      c.translate(lx, ly);
      c.rotate(s * (0.75 + a * 0.6));
      c.fillStyle = i % 2 ? '#94ad94' : '#6f9279';
      c.beginPath();
      c.ellipse(2, s * 15, 9, 23, s * 0.25, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  }
  c.restore();
}

function drawOrnament(c, x, y, t, rot) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.strokeStyle = t.accent;
  c.lineWidth = 3;
  for (let k = 0; k < 2; k++) {
    c.save();
    if (k) c.rotate(Math.PI / 2);
    c.beginPath();
    c.moveTo(10, 0);
    c.bezierCurveTo(48, -20, 68, 18, 102, 0);
    c.stroke();
    for (let i = 1; i <= 3; i++) {
      c.beginPath();
      c.ellipse(15 + i * 20, 0, 11, 4, -0.5, 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();
  }
  drawFloral(c, 0, 0, 24, '#b28a42', '#8e2f3c', 8);
  c.restore();
}

export function renderBiodataCanvas(
  canvas,
  t,
  d,
  img = null,
  opts = { prayer: true, hide: true }
) {
  if (!canvas) return;
  const c = canvas.getContext('2d');
  c.clearRect(0, 0, BIODATA_WIDTH, BIODATA_HEIGHT);
  c.fillStyle = t.bg;
  c.fillRect(0, 0, BIODATA_WIDTH, BIODATA_HEIGHT);
  const s = buildSections(d);
  const style = { hide: opts.hide };

  if (t.id === 'rajwada') {
    drawStrokeRect(c, 34, 34, BIODATA_WIDTH - 68, BIODATA_HEIGHT - 68, t.accent, 6);
    drawStrokeRect(c, 54, 54, BIODATA_WIDTH - 108, BIODATA_HEIGHT - 108, t.accent, 1.5);
    for (const [x, y, r] of [
      [47, 47, 0],
      [BIODATA_WIDTH - 47, 47, Math.PI / 2],
      [BIODATA_WIDTH - 47, BIODATA_HEIGHT - 47, Math.PI],
      [47, BIODATA_HEIGHT - 47, Math.PI * 1.5],
    ]) {
      drawOrnament(c, x, y, t, r);
    }
    drawPrayer(c, d, t, BIODATA_WIDTH / 2, 87, 830, opts.prayer);
    drawNameLine(c, d.name, 100, 152, 730, t, 62);
    drawText(c, 'M A R R I A G E   B I O D A T A', 102, 232, 19, t.accent, '700');
    drawPortrait(c, 884, 126, 250, 308, t, img, 'rounded');
    drawBlocks(c, [s.personal], 100, 308, 740, 505, t, { ...style, size: 23, heading: 32, keyW: 242, gap: 12 });
    drawBlocks(c, [s.about, s.career, s.family, s.contact], 100, 836, 1035, 780, t, { ...style, size: 24, heading: 31, keyW: 268, gap: 27, leading: 1.23 });
  } else if (t.id === 'gulmohar') {
    drawSprig(c, 4, 105, 1.15, -0.25);
    drawSprig(c, BIODATA_WIDTH - 5, BIODATA_HEIGHT - 105, 1.15, Math.PI - 0.25);
    for (const [x, y, r, col] of [
      [23, 21, 65, '#e4a3b1'],
      [106, 37, 46, '#d88da3'],
      [22, 139, 45, '#efb8c2'],
      [BIODATA_WIDTH - 25, BIODATA_HEIGHT - 25, 66, '#df9cad'],
      [BIODATA_WIDTH - 108, BIODATA_HEIGHT - 53, 45, '#eeb7c4'],
      [BIODATA_WIDTH - 32, BIODATA_HEIGHT - 145, 45, '#dc91a7'],
    ]) {
      drawFloral(c, x, y, r, col, '#e7be6e', 6, 0.3);
    }
    drawStrokeRect(c, 31, 31, BIODATA_WIDTH - 62, BIODATA_HEIGHT - 62, '#d9b0b6', 1.5);
    drawPrayer(c, d, t, BIODATA_WIDTH / 2, 72, 720, opts.prayer);
    drawPortrait(c, 485, 127, 270, 270, t, img, 'circle');
    const nameH = drawNameLine(c, d.name, BIODATA_WIDTH / 2, 426, 1000, t, 66, 'center');
    drawText(c, 'M A R R I A G E   B I O D A T A', BIODATA_WIDTH / 2, 432 + nameH, 17, t.accent, '700', SANS, 'center');
    drawLine(c, 530, 535, 710, 535, '#b98791', 2);
    drawBlocks(c, [s.personal, s.about], 98, 588, 490, 1034, t, { ...style, size: 25, heading: 34, keyW: 207, gap: 52 });
    drawBlocks(c, [s.career, s.family, s.contact], 654, 588, 490, 1034, t, { ...style, size: 25, heading: 34, keyW: 205, gap: 52 });
  } else if (t.id === 'sapphire') {
    c.fillStyle = '#114a60';
    c.fillRect(0, 0, 426, BIODATA_HEIGHT);
    c.fillStyle = '#d9b16f';
    c.fillRect(424, 0, 4, BIODATA_HEIGHT);
    drawPortrait(c, 73, 115, 280, 280, t, img, 'circle');
    const sideTheme = { ...t, head: '#fffbf0', ink: '#edf4f4' };
    const nameH = drawNameLine(c, d.name, 213, 437, 350, sideTheme, 52, 'center');
    drawText(c, 'MARRIAGE BIODATA', 213, 450 + nameH, 18, '#e2bd79', '600', SANS, 'center');
    drawLine(c, 60, 575, 366, 575, '#d1a766', 2);
    let cy = 623;
    if (hasContent(s.contact, opts.hide)) {
      drawText(c, 'Contact', 60, cy, 34, '#e7c37d', '700', SERIF);
      cy += 58;
      for (const [k, v] of s.contact.rows) {
        if (!v && opts.hide) continue;
        drawText(c, k, 60, cy, 20, '#b8d3dc');
        cy += 29;
        cy += drawWrapped(c, v || '—', 60, cy, 307, 25, '#f5fbfa', { leading: 1.28 });
        cy += 34;
      }
    }
    c.strokeStyle = '#bb9758';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(64, BIODATA_HEIGHT - 132);
    c.lineTo(181, BIODATA_HEIGHT - 132);
    c.lineTo(213, BIODATA_HEIGHT - 159);
    c.lineTo(245, BIODATA_HEIGHT - 132);
    c.lineTo(362, BIODATA_HEIGHT - 132);
    c.stroke();
    drawFloral(c, 213, BIODATA_HEIGHT - 97, 19, '#d1a766', '#114a60', 8);
    drawPrayer(c, d, t, 829, 68, 680, opts.prayer);
    drawBlocks(c, [s.personal, s.about, s.career, s.family], 484, 132, 685, 1540, t, { ...style, size: 28, heading: 38, keyW: 277, gap: 47, leading: 1.25 });
  } else if (t.id === 'ivory') {
    c.fillStyle = '#e6e5de';
    c.fillRect(0, 0, BIODATA_WIDTH, 12);
    drawPrayer(c, d, t, 90, 73, 810, opts.prayer, 'left');
    drawNameLine(c, d.name, 90, 146, 800, t, 70);
    drawText(c, 'M A R R I A G E   B I O D A T A', 93, 237, 20, '#777e76', '600');
    drawPortrait(c, 929, 72, 220, 268, t, img, 'square');
    drawLine(c, 90, 300, 870, 300, '#777e76', 2);
    drawBlocks(c, [s.personal, s.about, s.contact], 90, 390, 502, 1210, t, { ...style, size: 26, heading: 35, keyW: 215, gap: 56 });
    drawLine(c, 625, 390, 625, 1590, '#e0ddd5', 2);
    drawBlocks(c, [s.career, s.family], 676, 390, 475, 1210, t, { ...style, size: 25, heading: 35, keyW: 217, gap: 56 });
    drawLine(c, 90, BIODATA_HEIGHT - 107, 1150, BIODATA_HEIGHT - 107, '#777e76', 1.5);
    drawText(c, 'PERSONAL PROFILE', 90, BIODATA_HEIGHT - 81, 15, '#777e76', '600');
  } else if (t.id === 'nawab') {
    c.save();
    c.strokeStyle = t.accent;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(44, BIODATA_HEIGHT - 48);
    c.lineTo(44, 284);
    c.bezierCurveTo(44, 105, 389, 116, 620, 28);
    c.bezierCurveTo(851, 116, 1196, 105, 1196, 284);
    c.lineTo(1196, BIODATA_HEIGHT - 48);
    c.closePath();
    c.stroke();
    c.restore();
    drawPrayer(c, d, t, BIODATA_WIDTH / 2, 104, 700, opts.prayer);
    drawPortrait(c, 492, 166, 256, 320, t, img, 'arch');
    const nameH = drawNameLine(c, d.name, BIODATA_WIDTH / 2, 520, 1050, t, 68, 'center');
    drawText(c, 'M A R R I A G E   B I O D A T A', BIODATA_WIDTH / 2, 530 + nameH, 19, '#c5a86d', '600', SANS, 'center');
    drawLine(c, 455, 640, 785, 640, t.accent, 2);
    drawFloral(c, BIODATA_WIDTH / 2, 640, 13, t.accent, t.bg, 8);
    drawBlocks(c, [s.personal, s.about], 106, 699, 489, 931, t, { ...style, size: 23, heading: 32, keyW: 210, gap: 42 });
    drawBlocks(c, [s.career, s.family, s.contact], 655, 699, 489, 931, t, { ...style, size: 23, heading: 32, keyW: 211, gap: 42 });
  }
}

export function buildBiodataPdfBlob(canvas) {
  const raw = atob(canvas.toDataURL('image/jpeg', 0.98).split(',')[1]);
  const jpg = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) jpg[i] = raw.charCodeAt(i);
  const enc = new TextEncoder();
  const parts = [];
  const offsets = [0];
  let length = 0;
  const push = (v) => {
    const bytes = typeof v === 'string' ? enc.encode(v) : v;
    parts.push(bytes);
    length += bytes.length;
  };
  const obj = (n, body) => {
    offsets[n] = length;
    push(`${n} 0 obj\n`);
    for (const v of body) push(v);
    push('\nendobj\n');
  };
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
  obj(2, ['<< /Type /Pages /Kids [3 0 R] /Count 1 >>']);
  obj(3, ['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>']);
  obj(4, [
    `<< /Type /XObject /Subtype /Image /Width ${BIODATA_WIDTH} /Height ${BIODATA_HEIGHT} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`,
    jpg,
    '\nendstream',
  ]);
  const stream = 'q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n';
  obj(5, [`<< /Length ${enc.encode(stream).length} >>\nstream\n${stream}endstream`]);
  const xref = length;
  push('xref\n0 6\n0000000000 65535 f \n');
  for (let i = 1; i <= 5; i++) push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}

export function getBiodataFilename(name, ext) {
  const n = (name || 'Marriage')
    .trim()
    .replace(/[^\p{L}\p{N} _-]/gu, '')
    .replace(/\s+/g, '-') || 'Marriage';
  return `${n}-Biodata.${ext}`;
}
