import t from '../locales/he';

const STYLE = `
  body { font-family: Arial, sans-serif; padding: 20px }
  table { width: 100%; border-collapse: collapse }
  th, td { border: 1px solid #ccc; padding: 8px; text-align: right }
  th { background: #f3f4f6 }`;

const COLUMNS = [
  [t.users.name, 'name'],
  [t.students.idNumber, 'id_number'],
  [t.students.number, 'student_number'],
  [t.students.fatherPhone, 'phone_father'],
  [t.students.motherPhone, 'phone_mother'],
  [t.students.homePhone, 'phone_home'],
  [t.students.parentEmail, 'parent_email'],
];

function escapeHtml(value) {
  const element = document.createElement('div');
  element.textContent = value;
  return element.innerHTML;
}

const row = (tag, cells) => `<tr>${cells.map((c) => `<${tag}>${escapeHtml(c)}</${tag}>`).join('')}</tr>`;

export function printRoster(className, students) {
  const title = `${t.classes.named(className)} — ${t.classes.roster}`;
  const head = row('th', ['#', ...COLUMNS.map(([label]) => label)]);
  const body = students.map((s, i) => row('td', [i + 1, ...COLUMNS.map(([, key]) => s[key] || '—')])).join('');

  const win = window.open('', '_blank');
  win.document.write(`<html lang="he" dir="rtl"><head><title>${escapeHtml(title)}</title><style>${STYLE}</style></head>
    <body><h2>${escapeHtml(title)}</h2><table><thead>${head}</thead><tbody>${body}</tbody></table></body></html>`);
  win.document.close();
  win.print();
}
