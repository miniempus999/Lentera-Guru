import {
  DocComponentId,
  SchoolIdentity,
  TeacherProfile,
  TeacherTask,
} from '../types/school';
import { generateAllTasksWordBlob, generateWordDocBlob } from './markdownDoc';

export interface TaskPdfEntry {
  task: TeacherTask;
  teacher?: TeacherProfile;
}

function printHtmlViaHiddenIframe(html: string, title: string): void {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    throw new Error('Tidak dapat membuka dialog cetak PDF di browser ini.');
  }

  doc.open();
  doc.write(html);
  doc.close();
  doc.title = title;

  const cleanup = () => {
    window.setTimeout(() => {
      iframe.remove();
    }, 1000);
  };

  iframe.contentWindow.addEventListener('afterprint', cleanup, { once: true });
  window.setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    cleanup();
  }, 250);
}

export async function generateAllTasksPdfBlob(
  entries: TaskPdfEntry[],
  school: SchoolIdentity,
  onlyComponents?: DocComponentId[],
): Promise<Blob> {
  return generateAllTasksWordBlob(entries, school, onlyComponents);
}

export async function generatePdfBlob(
  task: TeacherTask,
  school: SchoolIdentity,
  teacher?: TeacherProfile,
  onlyComponents?: DocComponentId[],
): Promise<Blob> {
  return generateWordDocBlob(task, school, teacher, onlyComponents);
}

export async function downloadAsPdfDoc(
  task: TeacherTask,
  school: SchoolIdentity,
  teacher?: TeacherProfile,
  onlyComponents?: DocComponentId[],
): Promise<void> {
  const blob = await generatePdfBlob(task, school, teacher, onlyComponents);
  const html = await blob.text();
  printHtmlViaHiddenIframe(html, task.topic || 'Perangkat Ajar');
}

export async function downloadAllTasksAsPdf(
  entries: TaskPdfEntry[],
  school: SchoolIdentity,
  filenameSlug = 'semua-modul-ajar',
  onlyComponents?: DocComponentId[],
): Promise<void> {
  const blob = await generateAllTasksPdfBlob(entries, school, onlyComponents);
  const html = await blob.text();
  printHtmlViaHiddenIframe(html, filenameSlug);
}
