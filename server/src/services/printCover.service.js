const path = require('path');
const PDFDocument = require('pdfkit');
const printRequestsDAL = require('../dal/printRequests.dal');
const AppError = require('../utils/AppError');
const { drawRtl, isolate } = require('../utils/pdfRtl');
const t = require('../locales/he');

const FONTS_DIR = path.join(__dirname, '../../assets/fonts');
const MARGIN = 50;
const LINE_HEIGHT = 28;
const VALUE_OFFSET = 150;
const PRIORITY_COLORS = { urgent: '#dc2626', important: '#d97706', normal: '#059669' };

const formatDate = (value) => new Date(value).toLocaleDateString('he-IL');
const formatDateTime = (value) =>
  new Date(value).toLocaleString('he-IL', { dateStyle: 'short', timeStyle: 'short' });

function drawHeader(doc, right) {
  doc.rect(0, 0, doc.page.width, 120).fill('#1e3a5f');
  doc.font('bold').fontSize(20).fillColor('#ffffff');
  drawRtl(doc, t.cover.title, right, 40);
  doc.font('regular').fontSize(13).fillColor('#a0c4ff');
  drawRtl(doc, t.cover.tagline, right, 72);
  doc.font('bold').fontSize(30).fillColor('#ffffff').text('EduFlow', MARGIN, 38, { lineBreak: false });
}

function drawPriority(doc, priority) {
  doc.roundedRect(MARGIN, 134, 90, 28, 6).fill(PRIORITY_COLORS[priority] || '#6b7280');
  const label = t.priority[priority] ?? priority;
  doc.font('bold').fontSize(12).fillColor('#ffffff');
  drawRtl(doc, label, MARGIN + 45 + doc.widthOfString(label, { features: [] }) / 2, 139);
}

function drawField(doc, label, value, right, y) {
  doc.font('bold').fontSize(11).fillColor('#6b7280');
  drawRtl(doc, label, right, y + 2);
  doc.font('regular').fontSize(14).fillColor('#111827');
  drawRtl(doc, value || '—', right - VALUE_OFFSET, y);
  doc.moveTo(MARGIN, y + 23).lineTo(right, y + 23).strokeColor('#e5e7eb').lineWidth(1).stroke();
}

function drawFiles(doc, files, right, startY) {
  doc.font('bold').fontSize(11).fillColor('#6b7280');
  drawRtl(doc, t.cover.files(files.length), right, startY);
  doc.font('regular').fontSize(11).fillColor('#374151');
  files.forEach((file, i) => drawRtl(doc, `${i + 1}. ${file.original_name}`, right - 10, startY + 18 * (i + 1)));
}

function drawCover(doc, request) {
  const right = doc.page.width - MARGIN;
  const { classes = [], files = [] } = request;

  drawHeader(doc, right);
  drawPriority(doc, request.priority);

  const fields = [
    [t.cover.teacher, request.teacher_name],
    [t.cover.subject, request.subject_name],
    [t.cover.classes, classes.map((c) => isolate(`${c.class_name} (${c.copies_count})`)).join(', ')],
    [t.cover.totalStudents, classes.reduce((sum, c) => sum + c.copies_count, 0)],
    [t.cover.totalCopies, request.total_copies],
    [t.cover.lessonDate, request.lesson_date && formatDate(request.lesson_date)],
    [t.cover.lessonTime, request.lesson_time?.slice(0, 5)],
    [t.cover.status, t.status[request.status] ?? request.status],
    [t.cover.submitted, formatDateTime(request.created_at)],
  ];

  let y = 175;
  for (const [label, value] of fields) {
    drawField(doc, label, value, right, y);
    y += LINE_HEIGHT;
  }
  if (files.length) drawFiles(doc, files, right, y + 10);
}

async function generateCoverPage(requestId, res) {
  const request = await printRequestsDAL.findById(requestId);
  if (!request) throw new AppError(t.errors.printRequestNotFound, 404);

  const doc = new PDFDocument({ size: 'A4', margin: MARGIN });
  doc.registerFont('regular', path.join(FONTS_DIR, 'Heebo_400Regular.ttf'));
  doc.registerFont('bold', path.join(FONTS_DIR, 'Heebo_700Bold.ttf'));

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="cover-${requestId}.pdf"`);
  doc.pipe(res);
  drawCover(doc, request);
  doc.end();
}

module.exports = { generateCoverPage };
