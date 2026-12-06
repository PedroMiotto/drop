import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  createTransfer,
  deleteTransfer,
  getFileDownloadUrl,
  getTransfer,
  reportTransfer
} from './api';

/* ==========================================================================
1. Constantes e dicionário de idiomas (I18N)
   ========================================================================== */

const MAX_FILES = 10;
const MAX_FILE_BYTES = 50 * 1024 * 1024;
const MAX_TOTAL_BYTES = 100 * 1024 * 1024;
const SESSION_TRANSFER_KEY = 'drop-active-transfer';
const BLOCKED_EXTS = [
  'exe', 'bat', 'cmd', 'com', 'msi', 'scr', 'vbs', 'js',
  'jar', 'ps1', 'sh', 'php', 'pif', 'hta', 'cpl'
];

const IMAGE_EXTS = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'bmp', 'avif'];
const ARCHIVE_EXTS = ['zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz'];
const MEDIA_EXTS = ['mp4', 'mov', 'mkv', 'avi', 'webm', 'mp3', 'wav', 'ogg', 'flac'];
const CODE_EXTS = ['json', 'xml', 'csv', 'md', 'txt', 'yaml', 'yml', 'ts', 'tsx', 'jsx', 'css', 'html', 'java', 'py', 'c', 'cpp'];

const I18N = {
  en: {
    brandName: 'Drop',
    langToggleLabel: 'Switch language to Portuguese (Brazil)',
    langToggleText: 'PT',
    themeToLight: 'Switch to light theme',
    themeToDark: 'Switch to dark theme',
    homeAria: 'Drop, back to home',
    homeTitle: 'Send files without login.',
    homeSubtitle: 'Fast, direct, and private. Generate a link or QR Code right away.',
    dropHint: 'Drag and drop your files here',
    or: 'or',
    selectFiles: 'Select files',
    limitsNote: 'Up to 10 files · Max. 50 MB per file (100 MB total)',
    errMaxFiles: 'Limit of 10 files per transfer exceeded.',
    errBlockedExt: 'File type blocked for security reasons.',
    errMaxFileSize: 'Exceeds the 50 MB limit per file.',
    errTotalSize: 'Total file size exceeds the 100 MB limit.',
    defaultFileName: 'file',
    filesSelectedAnnouncement: (count) => `${count} file(s) selected.`,
    reviewTitle: 'Review files before sending',
    selectedCountTitle: (count) => `${count} file(s) selected`,
    filesWithIssues: (count) => `${count} file(s) with an issue.`,
    usageSummary: (used, slots) => `${used} of 100 MB used · ${slots} slot(s) left`,
    sortLabel: 'Organize by:',
    sortDefault: 'Order',
    sortName: 'Name',
    sortSize: 'Size',
    dragHandleAria: (name) => `Drag to reorder ${name}. Use up or down arrow keys to move.`,
    removeErrorAlert: 'Remove the items highlighted in red to enable sending.',
    removeFileAria: (name) => `Remove ${name}`,
    addMoreFiles: '+ Add more files',
    dropMoreInline: 'or drag and drop here',
    expiresInLabel: 'Expires automatically in:',
    exp1h: '1 hour',
    exp24h: '24 hours',
    exp7d: '7 days',
    sendFiles: (count) => `Send ${count} file(s)`,
    uploadingTitle: (count) => `Uploading ${count} file(s)...`,
    uploadingSubtitle: 'Keep this tab open until it finishes.',
    cancelUpload: 'Cancel upload',
    uploadDoneAnnouncement: 'Transfer completed.',
    uploadNetworkError: 'Connection error while uploading.',
    uploadErrorTitle: 'Upload interrupted',
    uploadErrorAlert: 'Your files are still selected. Check your connection and try again.',
    retryUpload: 'Try again',
    uploadInterruptedAnnouncement: 'Upload interrupted.',
    transferCompletedBadge: 'Transfer completed',
    readyToShareTitle: 'Ready to share.',
    expiresAtPrefix: 'Expires at',
    timeRemainingLessThanMin: 'Expires in less than 1 min',
    timeRemainingMinutes: (mins) => `Expires in ${mins}m`,
    timeRemainingHours: (hrs, mins) =>
      mins > 0 ? `Expires in ${hrs}h ${mins}m` : `Expires in ${hrs}h`,
    timeRemainingDays: (days, hrs) =>
      hrs > 0 ? `Expires in ${days}d ${hrs}h` : `Expires in ${days}d`,
    timeRemainingExpired: 'Expired',
    qrAlt: 'QR Code to open the download link',
    qrHint: 'Point your phone camera to open',
    shareLinkAria: 'Transfer link',
    copied: 'Copied!',
    copy: 'Copy',
    linkCopiedAnnouncement: 'Link copied to clipboard.',
    sendNewFiles: 'Send new files',
    confirmDeletePrompt: 'Are you sure? Click again to delete',
    deleteNow: 'Delete transfer now',
    confirmDeleteAnnouncement: 'Click again to confirm deletion.',
    deletedReason: 'Transfer deleted early by sender.',
    transferDeletedAnnouncement: 'Transfer deleted.',
    deleteErrorFallback: 'Could not delete transfer.',
    downloadTitle: (count) => `Received ${count} file(s)`,
    downloadButton: 'Download',
    downloadingButton: 'Downloading...',
    downloadFailedFallback: 'Could not download file.',
    confirmReportPrompt: 'Are you sure? Click again to report',
    confirmReportAnnouncement: 'Click again to confirm report.',
    reportSuccess: 'Report submitted.',
    reportErrorFallback: 'Could not submit report.',
    sendMyFiles: 'Send my files',
    reportContent: 'Report content',
    expiredFallbackReason: 'This link is no longer available or has expired.',
    expiredTitle: 'This transfer has expired',
    expiredSubtitleFallback: 'The link is no longer available.',
    loadingTransfer: 'Loading transfer...',
    footerTemporaryFiles: 'Temporary files',
    footerNewTransfer: 'New transfer'
  },
  pt: {
    brandName: 'Drop',
    langToggleLabel: 'Mudar idioma para inglês',
    langToggleText: 'EN',
    themeToLight: 'Alternar para tema claro',
    themeToDark: 'Alternar para tema escuro',
    homeAria: 'Drop, voltar ao início',
    homeTitle: 'Envie arquivos sem login.',
    homeSubtitle: 'Rápido, direto e privado. Gere um link ou QR Code na hora.',
    dropHint: 'Arraste e solte seus arquivos aqui',
    or: 'ou',
    selectFiles: 'Selecionar arquivos',
    limitsNote: 'Até 10 arquivos · Máx. 50 MB por arquivo (100 MB no total)',
    errMaxFiles: 'Limite de 10 arquivos por transferência excedido.',
    errBlockedExt: 'Tipo de arquivo bloqueado por segurança.',
    errMaxFileSize: 'Excede o limite de 50 MB por arquivo.',
    errTotalSize: 'Soma dos arquivos excede o limite de 100 MB.',
    defaultFileName: 'arquivo',
    filesSelectedAnnouncement: (count) => `${count} arquivo(s) selecionado(s).`,
    reviewTitle: 'Revise os arquivos antes de enviar',
    selectedCountTitle: (count) => `${count} arquivo(s) selecionado(s)`,
    filesWithIssues: (count) => `${count} arquivo(s) com problema.`,
    usageSummary: (used, slots) => `${used} de 100 MB utilizados · Restam ${slots} vaga(s)`,
    sortLabel: 'Organizar por:',
    sortDefault: 'Ordem',
    sortName: 'Nome',
    sortSize: 'Tamanho',
    dragHandleAria: (name) => `Arraste para reordenar ${name}. Use as setas para cima ou para baixo.`,
    removeErrorAlert: 'Remova os itens destacados em vermelho para liberar o envio.',
    removeFileAria: (name) => `Remover ${name}`,
    addMoreFiles: '+ Adicionar mais arquivos',
    dropMoreInline: 'ou arraste e solte aqui',
    expiresInLabel: 'Expira automaticamente em:',
    exp1h: '1 hora',
    exp24h: '24 horas',
    exp7d: '7 dias',
    sendFiles: (count) => `Enviar ${count} arquivo(s)`,
    uploadingTitle: (count) => `Enviando ${count} arquivo(s)...`,
    uploadingSubtitle: 'Mantenha esta aba aberta até concluir.',
    cancelUpload: 'Cancelar envio',
    uploadDoneAnnouncement: 'Transferência concluída.',
    uploadNetworkError: 'Falha de conexão durante o envio.',
    uploadErrorTitle: 'Envio interrompido',
    uploadErrorAlert: 'Seus arquivos continuam selecionados. Verifique a conexão e tente novamente.',
    retryUpload: 'Tentar novamente',
    uploadInterruptedAnnouncement: 'Envio interrompido.',
    transferCompletedBadge: 'Transferência concluída',
    readyToShareTitle: 'Pronto para compartilhar.',
    expiresAtPrefix: 'Expira em',
    timeRemainingLessThanMin: 'Expira em menos de 1 min',
    timeRemainingMinutes: (mins) => `Expira em ${mins}m`,
    timeRemainingHours: (hrs, mins) =>
      mins > 0 ? `Expira em ${hrs}h ${mins}m` : `Expira em ${hrs}h`,
    timeRemainingDays: (days, hrs) =>
      hrs > 0 ? `Expira em ${days}d ${hrs}h` : `Expira em ${days}d`,
    timeRemainingExpired: 'Expirado',
    qrAlt: 'QR Code para abrir o link de download',
    qrHint: 'Aponte a câmera do celular para abrir',
    shareLinkAria: 'Link da transferência',
    copied: 'Copiado!',
    copy: 'Copiar',
    linkCopiedAnnouncement: 'Link copiado para a área de transferência.',
    sendNewFiles: 'Enviar novos arquivos',
    confirmDeletePrompt: 'Tem certeza? Clique novamente para excluir',
    deleteNow: 'Excluir transferência agora',
    confirmDeleteAnnouncement: 'Clique novamente para confirmar a exclusão.',
    deletedReason: 'Transferência excluída antecipadamente pelo remetente.',
    transferDeletedAnnouncement: 'Transferência excluída.',
    deleteErrorFallback: 'Não foi possível excluir.',
    downloadTitle: (count) => `Recebeu ${count} arquivo(s)`,
    downloadButton: 'Baixar',
    downloadingButton: 'Baixando...',
    downloadFailedFallback: 'Não foi possível baixar o arquivo.',
    confirmReportPrompt: 'Tem certeza? Clique novamente para denunciar',
    confirmReportAnnouncement: 'Clique novamente para confirmar a denúncia.',
    reportSuccess: 'Denúncia registrada.',
    reportErrorFallback: 'Não foi possível registrar a denúncia.',
    sendMyFiles: 'Enviar meus arquivos',
    reportContent: 'Denunciar conteúdo',
    expiredFallbackReason: 'O link não está mais disponível ou expirou.',
    expiredTitle: 'Esta transferência expirou',
    expiredSubtitleFallback: 'O link não está mais disponível.',
    loadingTransfer: 'Carregando transferência...',
    footerTemporaryFiles: 'Arquivos temporários',
    footerNewTransfer: 'Nova transferência'
  }
};

/* ==========================================================================
2. Funções utilitárias, ícones de arquivo e persistência de sessão
   ========================================================================== */

function getFileExtension(name) {
  if (!name || !name.includes('.')) return '';
  return name.split('.').pop().trim().toLowerCase().slice(0, 4);
}

function DragDotsIcon() {
  return (
    <svg
      width="12"
      height="16"
      viewBox="0 0 12 16"
      fill="currentColor"
      aria-hidden="true"
    >
      <circle cx="3.5" cy="3.5" r="1.35" />
      <circle cx="8.5" cy="3.5" r="1.35" />
      <circle cx="3.5" cy="8" r="1.35" />
      <circle cx="8.5" cy="8" r="1.35" />
      <circle cx="3.5" cy="12.5" r="1.35" />
      <circle cx="8.5" cy="12.5" r="1.35" />
    </svg>
  );
}

function FileTypeIcon({ fileName }) {
  const ext = getFileExtension(fileName);
  const badgeLabel = ext || 'FILE';

  let kind = 'generic';
  if (IMAGE_EXTS.includes(ext)) kind = 'image';
  else if (ext === 'pdf') kind = 'pdf';
  else if (ARCHIVE_EXTS.includes(ext)) kind = 'archive';
  else if (MEDIA_EXTS.includes(ext)) kind = 'media';
  else if (CODE_EXTS.includes(ext)) kind = 'code';

  return (
    <div className="file-type-badge" aria-hidden="true">
      {kind === 'image' && (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <path d="m21 15-5-5L5 21" />
        </svg>
      )}
      {kind === 'pdf' && (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="8" y1="13" x2="16" y2="13" />
          <line x1="8" y1="17" x2="13" y2="17" />
        </svg>
      )}
      {kind === 'archive' && (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 8v13H3V8" />
          <path d="M1 3h22v5H1z" />
          <path d="M10 12h4" />
        </svg>
      )}
      {kind === 'media' && (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="5 3 19 12 5 21 5 3" />
        </svg>
      )}
      {kind === 'code' && (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </svg>
      )}
      {kind === 'generic' && (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
        </svg>
      )}
      <span className="file-type-ext">{badgeLabel}</span>
    </div>
  );
}

function sortFileItems(list, sortBy, getName, getSize, getKey) {
  if (!Array.isArray(list) || list.length <= 1) {
    return list;
  }
  if (Array.isArray(sortBy) && getKey) {
    const posMap = new Map(sortBy.map((k, idx) => [k, idx]));
    return [...list].sort((a, b) => {
      const ia = posMap.has(getKey(a)) ? posMap.get(getKey(a)) : Number.MAX_SAFE_INTEGER;
      const ib = posMap.has(getKey(b)) ? posMap.get(getKey(b)) : Number.MAX_SAFE_INTEGER;
      return ia - ib;
    });
  }
  if (sortBy === 'order') {
    return list;
  }
  const copy = [...list];
  if (sortBy === 'name') {
    copy.sort((a, b) =>
      getName(a).localeCompare(getName(b), undefined, { sensitivity: 'base' })
    );
  } else if (sortBy === 'size') {
    copy.sort((a, b) => getSize(b) - getSize(a));
  }
  return copy;
}

function moveItemByIndex(list, fromIndex, toIndex) {
  if (
    !Array.isArray(list) ||
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length
  ) {
    return list;
  }
  const copy = [...list];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

function moveItemInList(list, fromKey, toKey) {
  if (!fromKey || !toKey || fromKey === toKey) return list;
  const fromIdx = list.findIndex((item) => item.key === fromKey);
  const toIdx = list.findIndex((item) => item.key === toKey);
  return moveItemByIndex(list, fromIdx, toIdx);
}

function readSavedTransfer() {
  try {
    const raw = sessionStorage.getItem(SESSION_TRANSFER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.transfer || !parsed.transfer.id) return null;
    if (parsed.transfer.expiresAt) {
      const expMs = new Date(parsed.transfer.expiresAt).getTime();
      if (!Number.isNaN(expMs) && expMs <= Date.now()) {
        sessionStorage.removeItem(SESSION_TRANSFER_KEY);
        return null;
      }
    }
    return parsed;
  } catch (_) {
    return null;
  }
}

function saveTransferToSession(transfer, expiration) {
  try {
    sessionStorage.setItem(
      SESSION_TRANSFER_KEY,
      JSON.stringify({ transfer, expiration })
    );
  } catch (_) {}
}

function clearTransferFromSession() {
  try {
    sessionStorage.removeItem(SESSION_TRANSFER_KEY);
  } catch (_) {}
}

function formatBytes(bytes, lang = 'en') {
  if (!bytes || bytes <= 0) return '0 B';
  const decimalSep = lang === 'pt' ? ',' : '.';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return mb.toFixed(1).replace('.', decimalSep) + ' MB';
  const kb = bytes / 1024;
  return kb.toFixed(0) + ' KB';
}

function formatExpiration(expiresAt, fallbackCode, lang = 'en', dict = I18N.en) {
  const locale = lang === 'pt' ? 'pt-BR' : 'en-US';
  if (expiresAt) {
    const date = new Date(expiresAt);
    if (!Number.isNaN(date.getTime())) {
      const now = new Date();
      const sameYear = date.getFullYear() === now.getFullYear();
      const datePart = new Intl.DateTimeFormat(locale, {
        month: 'short',
        day: 'numeric',
        ...(sameYear ? {} : { year: 'numeric' })
      }).format(date);
      const timePart = new Intl.DateTimeFormat(locale, {
        hour: '2-digit',
        minute: '2-digit'
      }).format(date);

      return lang === 'pt' ? `${datePart} às ${timePart}` : `${datePart}, ${timePart}`;
    }
  }

  const fallbackLabels = {
    '1h': dict.exp1h,
    '24h': dict.exp24h,
    '7d': dict.exp7d
  };
  return fallbackLabels[fallbackCode] || '';
}

function formatTimeRemaining(expiresAt, dict = I18N.en) {
  if (!expiresAt) return '';
  const targetMs = new Date(expiresAt).getTime();
  if (Number.isNaN(targetMs)) return '';

  const diffMs = targetMs - Date.now();
  if (diffMs <= 0) return dict.timeRemainingExpired;

  const totalMinutes = Math.floor(diffMs / 60000);
  if (totalMinutes < 1) return dict.timeRemainingLessThanMin;
  if (totalMinutes < 60) return dict.timeRemainingMinutes(totalMinutes);

  const totalHours = Math.floor(totalMinutes / 60);
  const remMinutes = totalMinutes % 60;
  if (totalHours < 24) return dict.timeRemainingHours(totalHours, remMinutes);

  const days = Math.floor(totalHours / 24);
  const remHours = totalHours % 24;
  return dict.timeRemainingDays(days, remHours);
}

function extractFilenameFromHeader(disposition, fallbackName) {
  if (disposition) {
    const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
    if (utf8Match && utf8Match[1]) {
      try {
        return decodeURIComponent(utf8Match[1]);
      } catch (_) {}
    }
    const quotedMatch = disposition.match(/filename="([^"]+)"/i);
    if (quotedMatch && quotedMatch[1]) return quotedMatch[1];
    const plainMatch = disposition.match(/filename=([^;]+)/i);
    if (plainMatch && plainMatch[1]) return plainMatch[1].trim();
  }
  return fallbackName;
}

function validateFileList(items, dict) {
  const totalBytes = items.reduce((acc, it) => acc + (it.file ? it.file.size : 0), 0);
  const overTotal = totalBytes > MAX_TOTAL_BYTES;

  return items.map((item, idx) => {
    const name = item.file.name || dict.defaultFileName;
    const ext = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
    let error = '';

    if (idx >= MAX_FILES) error = dict.errMaxFiles;
    else if (BLOCKED_EXTS.includes(ext)) error = dict.errBlockedExt;
    else if (item.file.size > MAX_FILE_BYTES) error = dict.errMaxFileSize;
    else if (overTotal) error = dict.errTotalSize;

    return { ...item, error };
  });
}

function readDownloadIdFromPath() {
  const match = window.location.pathname.match(/^\/d\/([^/]+)\/?$/);
  return match ? decodeURIComponent(match[1]) : null;
}

function fallbackCopyText(text, inputEl) {
  try {
    if (inputEl && typeof inputEl.select === 'function') {
      inputEl.focus();
      inputEl.select();
      inputEl.setSelectionRange(0, text.length);
    }
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '0';
    area.style.left = '0';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.focus();
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return Boolean(ok);
  } catch (_) {
    return false;
  }
}

/* ==========================================================================
3. Componente principal: estados, refs e efeitos
   ========================================================================== */

export default function App() {
  const initialSaved = useRef(readSavedTransfer()).current;
  const initialDownloadId = useRef(readDownloadIdFromPath()).current;

  const [lang, setLang] = useState(() => {
    try {
      const saved = localStorage.getItem('drop-lang');
      return saved === 'pt' || saved === 'en' ? saved : 'en';
    } catch (_) {
      return 'en';
    }
  });
  const [theme, setTheme] = useState(
    () => document.documentElement.getAttribute('data-theme') || 'dark'
  );
  const [screen, setScreen] = useState(() => {
    if (initialDownloadId) return 'loading';
    if (initialSaved) return 'done';
    return 'home';
  });
  const [entries, setEntries] = useState([]);
  const [sortBy, setSortBy] = useState('order');
  const [downloadSortBy, setDownloadSortBy] = useState('order');
  const [scrollbarVisible, setScrollbarVisible] = useState(false);
  const [spotifyDrag, setSpotifyDrag] = useState(null);
  const [committingDrag, setCommittingDrag] = useState(false);
  const [armedRemoveKey, setArmedRemoveKey] = useState(null);
  const [expiration, setExpiration] = useState(() =>
    initialSaved && initialSaved.expiration ? initialSaved.expiration : '24h'
  );
  const [isDragOver, setIsDragOver] = useState(false);
  const [progress, setProgress] = useState({ percent: 0, loaded: 0, total: 0 });
  const [uploadErrorMsg, setUploadErrorMsg] = useState('');
  const [createdTransfer, setCreatedTransfer] = useState(() =>
    initialSaved ? initialSaved.transfer : null
  );
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmReport, setConfirmReport] = useState(false);
  const [alreadyReported, setAlreadyReported] = useState(false);
  const [downloadData, setDownloadData] = useState(null);
  const [downloadingFileId, setDownloadingFileId] = useState(null);
  const [expiredReason, setExpiredReason] = useState('');
  const [reportStatus, setReportStatus] = useState('');
  const [livePolite, setLivePolite] = useState('');
  const [liveAssertive, setLiveAssertive] = useState('');

  const fileInputRef = useRef(null);
  const shareInputRef = useRef(null);
  const selectListRef = useRef(null);
  const downloadListRef = useRef(null);
  const itemRefsMap = useRef(new Map());
  const xhrAbortRef = useRef(null);
  const dragCounterRef = useRef(0);
  const pointerDragRef = useRef(null);
  const autoScrollRafRef = useRef(null);
  const commitRafRef = useRef(null);
  const scrollbarTimerRef = useRef(null);
  const copyTimerRef = useRef(null);
  const reportTimerRef = useRef(null);

  const t = I18N[lang] || I18N.en;

  useEffect(() => {
    document.title = `${t.brandName} — ${t.homeTitle}`;
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('drop-theme', theme);
    } catch (_) {}
  }, [theme, lang, t.brandName, t.homeTitle]);

  useEffect(() => {
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
    try {
      localStorage.setItem('drop-lang', lang);
    } catch (_) {}

    const dict = I18N[lang] || I18N.en;
    setEntries((prev) => {
      if (!prev.length) return prev;
      const rawItems = prev.map(({ key, file, isNew }) => ({ key, file, error: '', isNew }));
      const revalidated = validateFileList(rawItems, dict);
      setScreen((currentScreen) => {
        if (currentScreen !== 'select' && currentScreen !== 'validationError') {
          return currentScreen;
        }
        return revalidated.some((m) => Boolean(m.error)) ? 'validationError' : 'select';
      });
      return revalidated;
    });
  }, [lang]);

  useEffect(() => {
    if (!armedRemoveKey) return;

    const handleOutsidePointerDown = (e) => {
      if (!e.target.closest('[data-remove-btn="true"]')) {
        setArmedRemoveKey(null);
      }
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown);
  }, [armedRemoveKey]);

  useEffect(() => {
    const id = readDownloadIdFromPath();
    if (id) {
      loadDownloadScreen(id);
    }

    const onPopState = () => {
      const nextId = readDownloadIdFromPath();
      if (nextId) {
        loadDownloadScreen(nextId);
      } else {
        const saved = readSavedTransfer();
        if (saved) {
          setCreatedTransfer(saved.transfer);
          setScreen('done');
        } else {
          setScreen('home');
          setEntries([]);
        }
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      if (autoScrollRafRef.current) cancelAnimationFrame(autoScrollRafRef.current);
      if (commitRafRef.current) cancelAnimationFrame(commitRafRef.current);
      if (scrollbarTimerRef.current) clearTimeout(scrollbarTimerRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (reportTimerRef.current) clearTimeout(reportTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (screen !== 'done' || !createdTransfer) return;
    const shareUrl = window.location.origin + '/d/' + encodeURIComponent(createdTransfer.id);
    QRCode.toDataURL(shareUrl, {
      width: 160,
      margin: 1,
      color: { dark: '#09090B', light: '#FFFFFF' }
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [screen, createdTransfer]);

  useEffect(() => {
    function getActiveListElement(mode) {
      return mode === 'download' ? downloadListRef.current : selectListRef.current;
    }

    function computeSpotifyDragFrame(active, clientY) {
      const listEl = getActiveListElement(active.mode);
      const currentScrollTop = listEl ? listEl.scrollTop : 0;
      const scrollDelta = currentScrollTop - active.initialScrollTop;
      const dy = clientY - active.startY + scrollDelta;

      const activeRect = active.rects[active.fromIndex];
      const activeCenterY = activeRect.top + activeRect.height / 2 + dy;

      const hysteresis = 8;
      let targetIndex = active.fromIndex;

      if (dy > 0) {
        for (let i = active.fromIndex + 1; i < active.rects.length; i += 1) {
          const neighborRect = active.rects[i];
          const neighborCenterY = neighborRect.top + neighborRect.height / 2;
          if (activeCenterY > neighborCenterY + hysteresis) {
            targetIndex = i;
          }
        }
      } else if (dy < 0) {
        for (let i = active.fromIndex - 1; i >= 0; i -= 1) {
          const neighborRect = active.rects[i];
          const neighborCenterY = neighborRect.top + neighborRect.height / 2;
          if (activeCenterY < neighborCenterY - hysteresis) {
            targetIndex = i;
          }
        }
      }

      const movedShift =
        active.rects[active.fromIndex]?.height + active.gap || active.itemHeight + active.gap;

      setSpotifyDrag((prev) => ({
        mode: active.mode,
        key: active.key,
        fromIndex: active.fromIndex,
        targetIndex,
        dy,
        shift: movedShift,
        prevTargetIndex: prev ? prev.targetIndex : active.fromIndex
      }));
    }

    function stepAutoScroll() {
      const active = pointerDragRef.current;
      const listEl = active ? getActiveListElement(active.mode) : null;
      if (!active || !listEl) {
        autoScrollRafRef.current = null;
        return;
      }

      const listRect = listEl.getBoundingClientRect();
      const edgeZone = 34;
      let scrollSpeed = 0;

      if (active.lastClientY < listRect.top + edgeZone && listEl.scrollTop > 0) {
        const ratio = Math.min(1, (listRect.top + edgeZone - active.lastClientY) / edgeZone);
        scrollSpeed = -Math.max(2, Math.round(ratio * 7));
      } else if (
        active.lastClientY > listRect.bottom - edgeZone &&
        listEl.scrollTop + listEl.clientHeight < listEl.scrollHeight
      ) {
        const ratio = Math.min(1, (active.lastClientY - (listRect.bottom - edgeZone)) / edgeZone);
        scrollSpeed = Math.max(2, Math.round(ratio * 7));
      }

      if (scrollSpeed !== 0) {
        listEl.scrollTop += scrollSpeed;
        revealScrollbarTemporarily();
        computeSpotifyDragFrame(active, active.lastClientY);
      }

      autoScrollRafRef.current = requestAnimationFrame(stepAutoScroll);
    }

    function handleWindowPointerMove(e) {
      const active = pointerDragRef.current;
      if (!active) return;
      if (e.pointerType === 'mouse' && (e.buttons & 1) !== 1) {
        finishPointerDrag();
        return;
      }
      active.lastClientY = e.clientY;
      computeSpotifyDragFrame(active, e.clientY);

      if (!autoScrollRafRef.current) {
        autoScrollRafRef.current = requestAnimationFrame(stepAutoScroll);
      }
    }

    function finishPointerDrag() {
      const active = pointerDragRef.current;
      if (!active) return;
      pointerDragRef.current = null;
      if (autoScrollRafRef.current) {
        cancelAnimationFrame(autoScrollRafRef.current);
        autoScrollRafRef.current = null;
      }

      setSpotifyDrag((current) => {
        if (current && current.targetIndex !== current.fromIndex) {
          if (active.mode === 'download') {
            const reorderedKeys = moveItemByIndex(
              active.keysSnapshot,
              current.fromIndex,
              current.targetIndex
            );
            setCommittingDrag(true);
            setDownloadSortBy(reorderedKeys);
          } else {
            const reordered = moveItemByIndex(
              active.orderedSnapshot,
              current.fromIndex,
              current.targetIndex
            ).map((item) => ({ ...item, isNew: false }));
            setCommittingDrag(true);
            setSortBy('order');
            setEntries(validateFileList(reordered, t));
          }
          if (commitRafRef.current) cancelAnimationFrame(commitRafRef.current);
          commitRafRef.current = requestAnimationFrame(() => {
            commitRafRef.current = requestAnimationFrame(() => {
              setCommittingDrag(false);
            });
          });
        }
        return null;
      });
    }

    window.addEventListener('pointermove', handleWindowPointerMove);
    window.addEventListener('pointerup', finishPointerDrag);
    window.addEventListener('pointercancel', finishPointerDrag);
    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', finishPointerDrag);
      window.removeEventListener('pointercancel', finishPointerDrag);
      if (autoScrollRafRef.current) {
        cancelAnimationFrame(autoScrollRafRef.current);
        autoScrollRafRef.current = null;
      }
    };
  }, [t]);

  /* ==========================================================================
4. Manipuladores de arquivos, reordenação, barra de rolagem e drag-and-drop
     ========================================================================== */

  function revealScrollbarTemporarily() {
    setScrollbarVisible(true);
    if (scrollbarTimerRef.current) clearTimeout(scrollbarTimerRef.current);
    scrollbarTimerRef.current = setTimeout(() => {
      setScrollbarVisible(false);
    }, 900);
  }

  function handleListMouseLeave() {
    if (scrollbarTimerRef.current) clearTimeout(scrollbarTimerRef.current);
    scrollbarTimerRef.current = setTimeout(() => {
      setScrollbarVisible(false);
    }, 450);
  }

  function beginSpotifyRowDrag(e, key, index, listSnapshot, mode = 'select') {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();

    setArmedRemoveKey(null);
    setCommittingDrag(false);
    if (mode === 'select') {
      setEntries((prev) => prev.map((it) => (it.isNew ? { ...it, isNew: false } : it)));
    }

    const listEl = mode === 'download' ? downloadListRef.current : selectListRef.current;
    const rects = listSnapshot.map((item) => {
      const el = itemRefsMap.current.get(`${mode}:${item.key}`);
      return el ? el.getBoundingClientRect() : { top: 0, bottom: 58, height: 58 };
    });

    const firstRect = rects[0];
    const secondRect = rects[1];
    const itemHeight = rects[index]?.height || firstRect?.height || 58;
    const gap =
      firstRect && secondRect
        ? Math.max(0, secondRect.top - firstRect.bottom)
        : 8;

    pointerDragRef.current = {
      mode,
      key,
      fromIndex: index,
      startY: e.clientY,
      lastClientY: e.clientY,
      initialScrollTop: listEl ? listEl.scrollTop : 0,
      rects,
      itemHeight,
      gap,
      orderedSnapshot: listSnapshot.map((item) => ({ ...item, isNew: false })),
      keysSnapshot: listSnapshot.map((item) => item.key)
    };

    revealScrollbarTemporarily();
    setSpotifyDrag({
      mode,
      key,
      fromIndex: index,
      targetIndex: index,
      dy: 0,
      shift: itemHeight + gap,
      prevTargetIndex: index
    });
  }

  function getItemTransformStyle(index, key, mode = 'select') {
    if (!spotifyDrag || spotifyDrag.mode !== mode) return undefined;
    if (spotifyDrag.key === key) {
      return {
        transform: `translate3d(0, ${spotifyDrag.dy}px, 0) scale(1.01)`
      };
    }

    const { fromIndex, targetIndex, shift } = spotifyDrag;
    if (fromIndex < targetIndex && index > fromIndex && index <= targetIndex) {
      return { transform: `translate3d(0, ${-shift}px, 0)` };
    }
    if (fromIndex > targetIndex && index >= targetIndex && index < fromIndex) {
      return { transform: `translate3d(0, ${shift}px, 0)` };
    }

    return { transform: 'translate3d(0, 0, 0)' };
  }

  async function loadDownloadScreen(transferId) {
    setReportStatus('');
    setConfirmReport(false);
    setAlreadyReported(false);
    if (reportTimerRef.current) clearTimeout(reportTimerRef.current);
    setDownloadingFileId(null);
    setDownloadSortBy('order');
    setSpotifyDrag(null);
    setCommittingDrag(false);
    setArmedRemoveKey(null);
    setScreen('loading');
    try {
      const data = await getTransfer(transferId);
      setDownloadData(data);
      setScreen('download');
    } catch (err) {
      setExpiredReason(err.message || t.expiredFallbackReason);
      setScreen('expired');
    }
  }

  function addFiles(newFileList) {
    const incoming = Array.from(newFileList || []).map((f, i) => ({
      key: Date.now() + '-' + i + '-' + Math.random().toString(36).slice(2, 7),
      file: f,
      error: '',
      isNew: true
    }));
    if (!incoming.length) return;

    setArmedRemoveKey(null);
    const existingNormalized = entries.map((item) => ({ ...item, isNew: false }));
    const merged = validateFileList([...existingNormalized, ...incoming], t);
    setEntries(merged);
    const hasErrors = merged.some((m) => Boolean(m.error));
    setScreen(hasErrors ? 'validationError' : 'select');
    setLivePolite(t.filesSelectedAnnouncement(merged.length));
  }

  function hasDraggedFiles(e) {
    return Array.from(e.dataTransfer?.types || []).includes('Files');
  }

  function handleDragEnter(e) {
    e.preventDefault();
    if (!hasDraggedFiles(e)) return;
    dragCounterRef.current += 1;
    setIsDragOver(true);
  }

  function handleDragOver(e) {
    e.preventDefault();
    if (!hasDraggedFiles(e)) return;
    if (!isDragOver) setIsDragOver(true);
  }

  function handleDragLeave(e) {
    e.preventDefault();
    if (!hasDraggedFiles(e)) return;
    dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
    if (dragCounterRef.current === 0) {
      setIsDragOver(false);
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    dragCounterRef.current = 0;
    setIsDragOver(false);
    if (e.dataTransfer?.files?.length) {
      addFiles(e.dataTransfer.files);
    }
  }

  function handleSortChange(nextSort) {
    setArmedRemoveKey(null);
    setSortBy(nextSort);
  }

  function handleDownloadSortChange(nextSort) {
    setDownloadSortBy(nextSort);
  }

  function handleReorderByDotsKeyDown(e, key) {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const idx = orderedEntries.findIndex((item) => item.key === key);
    if (idx === -1) return;
    const swapIdx = e.key === 'ArrowUp' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= orderedEntries.length) return;
    const targetKey = orderedEntries[swapIdx].key;
    setSortBy('order');
    setEntries((prev) => validateFileList(moveItemInList(prev, key, targetKey), t));
  }

  function handleDownloadReorderByDotsKeyDown(e, fileId) {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const idx = orderedDownloadFiles.findIndex((f) => f.id === fileId);
    if (idx === -1) return;
    const swapIdx = e.key === 'ArrowUp' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= orderedDownloadFiles.length) return;
    const keys = orderedDownloadFiles.map((f) => f.id);
    setDownloadSortBy(moveItemByIndex(keys, idx, swapIdx));
  }

  function removeFile(key) {
    setArmedRemoveKey((prev) => (prev === key ? null : prev));
    const remaining = validateFileList(
      entries.filter((e) => e.key !== key),
      t
    );
    setEntries(remaining);
    if (!remaining.length) {
      dragCounterRef.current = 0;
      setIsDragOver(false);
      setSortBy('order');
      setSpotifyDrag(null);
      setCommittingDrag(false);
      setArmedRemoveKey(null);
      setScreen('home');
      return;
    }
    setScreen(remaining.some((m) => Boolean(m.error)) ? 'validationError' : 'select');
  }

  function handleRemoveButtonClick(e, key) {
    const isTouchDevice =
      e.pointerType === 'touch' ||
      e.pointerType === 'pen' ||
      (typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(hover: none), (pointer: coarse)').matches);

    if (isTouchDevice) {
      if (armedRemoveKey === key) {
        removeFile(key);
      } else {
        setArmedRemoveKey(key);
      }
      return;
    }

    removeFile(key);
  }

  function goHome() {
    clearTransferFromSession();
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    dragCounterRef.current = 0;
    setIsDragOver(false);
    setEntries([]);
    setSortBy('order');
    setDownloadSortBy('order');
    setSpotifyDrag(null);
    setCommittingDrag(false);
    setArmedRemoveKey(null);
    setCreatedTransfer(null);
    setDownloadData(null);
    setDownloadingFileId(null);
    setConfirmDelete(false);
    setConfirmReport(false);
    setAlreadyReported(false);
    if (reportTimerRef.current) clearTimeout(reportTimerRef.current);
    setCopied(false);
    setReportStatus('');
    setScreen('home');
  }

  /* ==========================================================================
5. Ações de envio, download, compartilhamento, exclusão e denúncia
     ========================================================================== */

  function startUpload() {
    const validFiles = orderedEntries.filter((e) => !e.error).map((e) => e.file);
    if (!validFiles.length || orderedEntries.some((e) => e.error)) return;

    setArmedRemoveKey(null);
    const totalBytes = validFiles.reduce((acc, f) => acc + f.size, 0);
    setUploadErrorMsg('');
    setConfirmDelete(false);
    setProgress({ percent: 0, loaded: 0, total: totalBytes });
    setScreen('uploading');

    createTransfer(
      validFiles,
      expiration,
      (loaded, total) => {
        const pct = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0;
        setProgress({ percent: pct, loaded, total });
      },
      (xhrInstance) => {
        xhrAbortRef.current = xhrInstance;
      }
    )
      .then((res) => {
        setCreatedTransfer(res);
        saveTransferToSession(res, expiration);
        setProgress((prev) => ({
          ...prev,
          percent: 100,
          loaded: prev.total || prev.loaded
        }));
        setScreen('done');
        setLivePolite(t.uploadDoneAnnouncement);
      })
      .catch((err) => {
        if (err && err.isAborted) {
          setScreen('select');
          return;
        }
        setUploadErrorMsg(err.message || t.uploadNetworkError);
        setScreen('uploadError');
        setLiveAssertive(t.uploadInterruptedAnnouncement);
      });
  }

  function handleCancelUpload() {
    if (xhrAbortRef.current) {
      xhrAbortRef.current.abort();
      xhrAbortRef.current = null;
    }
    setScreen('select');
  }

  async function handleDownloadFile(file) {
    if (!downloadData || !downloadData.id || downloadingFileId) return;
    setDownloadingFileId(file.id);

    try {
      const response = await fetch(getFileDownloadUrl(downloadData.id, file.id));

      if (!response.ok) {
        let errMsg = '';
        try {
          const errData = await response.json();
          if (errData && errData.message) errMsg = errData.message;
        } catch (_) {}

        if (response.status === 404 || response.status === 410) {
          setExpiredReason(errMsg || t.expiredFallbackReason);
          setScreen('expired');
          return;
        }

        setReportStatus(errMsg || t.downloadFailedFallback);
        return;
      }

      const blob = await response.blob();
      const filename = extractFilenameFromHeader(
        response.headers.get('Content-Disposition'),
        file.originalName || t.defaultFileName
      );
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch (_) {
      setReportStatus(t.downloadFailedFallback);
    } finally {
      setDownloadingFileId(null);
    }
  }

  async function handleCopyLink() {
    if (!createdTransfer) return;
    const url = window.location.origin + '/d/' + encodeURIComponent(createdTransfer.id);
    let success = false;

    if (window.isSecureContext && navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        success = true;
      } catch (_) {
        success = fallbackCopyText(url, shareInputRef.current);
      }
    } else {
      success = fallbackCopyText(url, shareInputRef.current);
    }

    if (success) {
      setCopied(true);
      setLivePolite(t.linkCopiedAnnouncement);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2500);
    } else if (shareInputRef.current) {
      shareInputRef.current.focus();
      shareInputRef.current.select();
    }
  }

  async function handleDeleteTransfer() {
    if (!createdTransfer) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      setLiveAssertive(t.confirmDeleteAnnouncement);
      return;
    }
    try {
      await deleteTransfer(createdTransfer.id, createdTransfer.deleteToken);
      clearTransferFromSession();
      setExpiredReason(t.deletedReason);
      setScreen('expired');
      setLivePolite(t.transferDeletedAnnouncement);
    } catch (err) {
      setConfirmDelete(false);
      setLiveAssertive(err.message || t.deleteErrorFallback);
    }
  }

  async function handleReport() {
    if (!downloadData || !downloadData.id || alreadyReported) return;
    if (!confirmReport) {
      setConfirmReport(true);
      setLiveAssertive(t.confirmReportAnnouncement);
      if (reportTimerRef.current) clearTimeout(reportTimerRef.current);
      reportTimerRef.current = setTimeout(() => {
        setConfirmReport(false);
      }, 4000);
      return;
    }

    if (reportTimerRef.current) clearTimeout(reportTimerRef.current);
    try {
      await reportTransfer(downloadData.id);
      setConfirmReport(false);
      setAlreadyReported(true);
      setReportStatus(t.reportSuccess);
      setLivePolite(t.reportSuccess);
    } catch (err) {
      setConfirmReport(false);
      if (err && (err.status === 404 || err.status === 410)) {
        setExpiredReason(err.message || t.expiredFallbackReason);
        setScreen('expired');
        return;
      }
      setReportStatus(err.message || t.reportErrorFallback);
    }
  }

  /* ==========================================================================
6. Valores derivados e renderização das telas
     ========================================================================== */

  const totalSelectedBytes = entries.reduce(
    (acc, e) => acc + (e.file ? e.file.size : 0),
    0
  );
  const errorCount = entries.filter((e) => Boolean(e.error)).length;
  const orderedEntries = sortFileItems(
    entries,
    sortBy,
    (item) => (item.file && item.file.name) || '',
    (item) => (item.file && item.file.size) || 0,
    (item) => item.key
  );
  const orderedDownloadFiles = downloadData
    ? sortFileItems(
        downloadData.files || [],
        downloadSortBy,
        (f) => f.originalName || '',
        (f) => f.sizeBytes || 0,
        (f) => f.id
      )
    : [];
  const activeDownloadSortId = Array.isArray(downloadSortBy) ? 'order' : downloadSortBy;
  const shareUrl = createdTransfer
    ? window.location.origin + '/d/' + encodeURIComponent(createdTransfer.id)
    : '';
  const downloadRemainingLabel = downloadData
    ? formatTimeRemaining(downloadData.expiresAt, t)
    : '';

  return (
    <div className="page-shell">
      <div className="ambient-backdrop" aria-hidden="true" />
      <div className="sr-only" aria-live="polite">{livePolite}</div>
      <div className="sr-only" role="alert" aria-live="assertive">{liveAssertive}</div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        hidden
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <header className="app-header">
        <button
          type="button"
          className="brand-wordmark"
          onClick={goHome}
          aria-label={t.homeAria}
        >
          <svg
            className="brand-arrow"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3v12"></path>
            <path d="m7 10 5 5 5-5"></path>
            <path d="M5 21h14"></path>
          </svg>
          <span>{t.brandName}</span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setLang((prev) => (prev === 'en' ? 'pt' : 'en'))}
            aria-label={t.langToggleLabel}
          >
            {t.langToggleText}
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            aria-label={theme === 'dark' ? t.themeToLight : t.themeToDark}
          >
            {theme === 'dark' ? (
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2" />
                <path d="M12 20v2" />
                <path d="m4.93 4.93 1.41 1.41" />
                <path d="m17.66 17.66 1.41 1.41" />
                <path d="M2 12h2" />
                <path d="M20 12h2" />
                <path d="m6.34 17.66-1.41 1.41" />
                <path d="m19.07 4.93-1.41 1.41" />
              </svg>
            ) : (
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
            )}
          </button>
        </div>
      </header>

      <main key={screen} className="main-container screen-enter">
        {screen === 'home' && (
          <section className="card" aria-labelledby="home-title">
            <div className="card-header">
              <h1 id="home-title" className="card-title">{t.homeTitle}</h1>
              <p className="card-subtitle">{t.homeSubtitle}</p>
            </div>

            <div
              className={'dropzone' + (isDragOver ? ' is-dragover' : '')}
              onDragEnter={handleDragEnter}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <div className="dropzone-icon" aria-hidden="true">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 19V5" />
                  <path d="m5 12 7-7 7 7" />
                </svg>
              </div>
              <p className="dropzone-hint">{t.dropHint}</p>
              <span className="field-label">{t.or}</span>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => fileInputRef.current && fileInputRef.current.click()}
              >
                {t.selectFiles}
              </button>
            </div>

            <p className="meta-note">{t.limitsNote}</p>
          </section>
        )}

        {(screen === 'select' || screen === 'validationError') && (
          <section
            className={'card' + (isDragOver ? ' is-dragover' : '')}
            aria-labelledby="select-title"
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <div className="card-header">
              <h1 id="select-title" className="card-title">
                {errorCount ? t.reviewTitle : t.selectedCountTitle(entries.length)}
              </h1>
              <p className="card-subtitle">
                {errorCount
                  ? t.filesWithIssues(errorCount)
                  : t.usageSummary(
                      formatBytes(totalSelectedBytes, lang),
                      Math.max(0, MAX_FILES - entries.length)
                    )}
              </p>
            </div>

            {entries.length > 1 && (
              <div className="list-toolbar">
                <span className="field-label">{t.sortLabel}</span>
                <div className="sort-pills" role="group" aria-label={t.sortLabel}>
                  {[
                    { id: 'order', label: t.sortDefault },
                    { id: 'name', label: t.sortName },
                    { id: 'size', label: t.sortSize }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className="sort-pill-btn"
                      aria-pressed={sortBy === opt.id}
                      onClick={() => handleSortChange(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {errorCount > 0 && (
              <div className="alert-box" role="alert">
                <span>{t.removeErrorAlert}</span>
              </div>
            )}

            <ul
              ref={selectListRef}
              className={
                'file-list' +
                (scrollbarVisible ? ' is-scrollbar-visible' : '') +
                (spotifyDrag?.mode === 'select' ? ' is-reordering' : '')
              }
              onScroll={revealScrollbarTemporarily}
              onMouseEnter={revealScrollbarTemporarily}
              onMouseLeave={handleListMouseLeave}
            >
              {orderedEntries.map((item, idx) => {
                const isDraggingThis =
                  spotifyDrag?.mode === 'select' && spotifyDrag.key === item.key;
                const itemClasses = [
                  'file-item',
                  item.error ? 'has-error' : '',
                  item.isNew ? 'is-new' : '',
                  isDraggingThis ? 'is-spotify-active' : '',
                  committingDrag ? 'is-committing' : ''
                ]
                  .filter(Boolean)
                  .join(' ');

                return (
                  <li
                    key={item.key}
                    data-item-key={item.key}
                    ref={(el) => {
                      const mapKey = `select:${item.key}`;
                      if (el) itemRefsMap.current.set(mapKey, el);
                      else itemRefsMap.current.delete(mapKey);
                    }}
                    className={itemClasses}
                    style={getItemTransformStyle(idx, item.key, 'select')}
                  >
                    {entries.length > 1 && (
                      <button
                        type="button"
                        className="drag-dots-btn"
                        aria-label={t.dragHandleAria(item.file.name)}
                        onPointerDown={(e) =>
                          beginSpotifyRowDrag(e, item.key, idx, orderedEntries, 'select')
                        }
                        onKeyDown={(e) => handleReorderByDotsKeyDown(e, item.key)}
                      >
                        <DragDotsIcon />
                      </button>
                    )}
                    <FileTypeIcon fileName={item.file.name} />
                    <div className="file-meta">
                      <span className="file-name">{item.file.name}</span>
                      <span className="file-size">{formatBytes(item.file.size, lang)}</span>
                      {item.error && <span className="file-error-text">{item.error}</span>}
                    </div>
                    <button
                      type="button"
                      data-remove-btn="true"
                      className={'file-remove-btn' + (armedRemoveKey === item.key ? ' is-armed' : '')}
                      onClick={(e) => handleRemoveButtonClick(e, item.key)}
                      aria-label={t.removeFileAria(item.file.name)}
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M18 6 6 18" />
                        <path d="m6 6 12 12" />
                      </svg>
                    </button>
                  </li>
                );
              })}
            </ul>

            <button
              type="button"
              className={'dropzone dropzone-action' + (isDragOver ? ' is-dragover' : '')}
              onClick={() => fileInputRef.current && fileInputRef.current.click()}
              onDragEnter={handleDragEnter}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <span className="dropzone-action-title">{t.addMoreFiles}</span>
              <span className="dropzone-action-sub">{t.dropMoreInline}</span>
            </button>

            <div className="expiration-group">
              <span className="field-label">{t.expiresInLabel}</span>
              <div className="segmented-control" role="radiogroup">
                {[
                  { v: '1h', l: t.exp1h },
                  { v: '24h', l: t.exp24h },
                  { v: '7d', l: t.exp7d }
                ].map((opt) => (
                  <button
                    key={opt.v}
                    type="button"
                    role="radio"
                    aria-checked={expiration === opt.v}
                    className="segment-btn"
                    onClick={() => setExpiration(opt.v)}
                  >
                    {opt.l}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-full"
              disabled={errorCount > 0 || entries.length === 0}
              onClick={startUpload}
            >
              {t.sendFiles(entries.length)}
            </button>
          </section>
        )}

        {screen === 'uploading' && (
          <section className="card" aria-labelledby="up-title">
            <div className="card-header">
              <h1 id="up-title" className="card-title">{t.uploadingTitle(entries.length)}</h1>
              <p className="card-subtitle">{t.uploadingSubtitle}</p>
            </div>

            <div>
              <div className="progress-header">
                <span className="progress-percent">{progress.percent}%</span>
                <span className="progress-bytes">
                  {formatBytes(progress.loaded, lang)} / {formatBytes(progress.total, lang)}
                </span>
              </div>
              <div
                className="progress-track"
                role="progressbar"
                aria-valuenow={progress.percent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="progress-fill"
                  style={{ width: progress.percent + '%' }}
                ></div>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-full"
              onClick={handleCancelUpload}
            >
              {t.cancelUpload}
            </button>
          </section>
        )}

        {screen === 'uploadError' && (
          <section className="card" aria-labelledby="uperr-title">
            <div className="card-header">
              <h1 id="uperr-title" className="card-title">{t.uploadErrorTitle}</h1>
              <p className="card-subtitle">{uploadErrorMsg}</p>
            </div>

            <div className="alert-box" role="alert">
              <span>{t.uploadErrorAlert}</span>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={startUpload}
            >
              {t.retryUpload}
            </button>
          </section>
        )}

        {screen === 'done' && createdTransfer && (
          <section className="card" aria-labelledby="done-title">
            <div className="card-header">
              <div className="status-badge">
                <span>{t.transferCompletedBadge}</span>
              </div>
              <h1 id="done-title" className="card-title">{t.readyToShareTitle}</h1>
              <p className="card-subtitle">
                {t.expiresAtPrefix} {formatExpiration(createdTransfer.expiresAt, expiration, lang, t)}
              </p>
            </div>

            <div className="qr-wrapper">
              <div className="qr-frame">
                {qrDataUrl && (
                  <img
                    src={qrDataUrl}
                    alt={t.qrAlt}
                    width="148"
                    height="148"
                  />
                )}
              </div>
              <span className="meta-note">{t.qrHint}</span>
            </div>

            <div className="share-box">
              <input
                ref={shareInputRef}
                className="share-input"
                type="text"
                readOnly
                value={shareUrl}
                aria-label={t.shareLinkAria}
                onFocus={(e) => e.target.select()}
              />
              <button
                type="button"
                className={'btn btn-primary' + (copied ? ' btn-copied' : '')}
                onClick={handleCopyLink}
              >
                {copied ? t.copied : t.copy}
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-secondary btn-full"
                onClick={goHome}
              >
                {t.sendNewFiles}
              </button>
              <button
                type="button"
                className="btn btn-ghost-danger btn-full"
                onClick={handleDeleteTransfer}
              >
                {confirmDelete ? t.confirmDeletePrompt : t.deleteNow}
              </button>
            </div>
          </section>
        )}

        {screen === 'download' && downloadData && (
          <section className="card" aria-labelledby="dl-title">
            <div className="card-header">
              <h1 id="dl-title" className="card-title">
                {t.downloadTitle((downloadData.files || []).length)}
              </h1>
              <p className="card-subtitle">
                {formatBytes(downloadData.totalSizeBytes || 0, lang)}
                {downloadRemainingLabel ? ` · ${downloadRemainingLabel}` : ''}
              </p>
            </div>

            {(downloadData.files || []).length > 1 && (
              <div className="list-toolbar">
                <span className="field-label">{t.sortLabel}</span>
                <div className="sort-pills" role="group" aria-label={t.sortLabel}>
                  {[
                    { id: 'order', label: t.sortDefault },
                    { id: 'name', label: t.sortName },
                    { id: 'size', label: t.sortSize }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className="sort-pill-btn"
                      aria-pressed={activeDownloadSortId === opt.id}
                      onClick={() => handleDownloadSortChange(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <ul
              ref={downloadListRef}
              className={
                'file-list' +
                (scrollbarVisible ? ' is-scrollbar-visible' : '') +
                (spotifyDrag?.mode === 'download' ? ' is-reordering' : '')
              }
              onScroll={revealScrollbarTemporarily}
              onMouseEnter={revealScrollbarTemporarily}
              onMouseLeave={handleListMouseLeave}
            >
              {orderedDownloadFiles.map((f, idx) => {
                const isDownloading = downloadingFileId === f.id;
                const isDraggingThis =
                  spotifyDrag?.mode === 'download' && spotifyDrag.key === f.id;
                const itemClasses = [
                  'file-item',
                  isDraggingThis ? 'is-spotify-active' : '',
                  committingDrag ? 'is-committing' : ''
                ]
                  .filter(Boolean)
                  .join(' ');

                return (
                  <li
                    key={f.id}
                    data-item-key={f.id}
                    ref={(el) => {
                      const mapKey = `download:${f.id}`;
                      if (el) itemRefsMap.current.set(mapKey, el);
                      else itemRefsMap.current.delete(mapKey);
                    }}
                    className={itemClasses}
                    style={getItemTransformStyle(idx, f.id, 'download')}
                  >
                    {(downloadData.files || []).length > 1 && (
                      <button
                        type="button"
                        className="drag-dots-btn"
                        aria-label={t.dragHandleAria(f.originalName)}
                        onPointerDown={(e) =>
                          beginSpotifyRowDrag(e, f.id, idx, orderedDownloadFiles, 'download')
                        }
                        onKeyDown={(e) => handleDownloadReorderByDotsKeyDown(e, f.id)}
                      >
                        <DragDotsIcon />
                      </button>
                    )}
                    <FileTypeIcon fileName={f.originalName} />
                    <div className="file-meta">
                      <span className="file-name">{f.originalName}</span>
                      <span className="file-size">{formatBytes(f.sizeBytes, lang)}</span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={Boolean(downloadingFileId)}
                      onClick={() => handleDownloadFile(f)}
                    >
                      {isDownloading ? t.downloadingButton : t.downloadButton}
                    </button>
                  </li>
                );
              })}
            </ul>

            {reportStatus && <div className="meta-note">{reportStatus}</div>}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                type="button"
                className="btn-ghost-subtle"
                onClick={goHome}
              >
                {t.sendMyFiles}
              </button>
              <button
                type="button"
                className="btn-ghost-danger"
                disabled={alreadyReported}
                onClick={handleReport}
              >
                {confirmReport ? t.confirmReportPrompt : t.reportContent}
              </button>
            </div>
          </section>
        )}

        {screen === 'expired' && (
          <section className="card" aria-labelledby="exp-title">
            <div className="empty-state-icon" aria-hidden="true">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <div className="card-header">
              <h1 id="exp-title" className="card-title">{t.expiredTitle}</h1>
              <p className="card-subtitle">{expiredReason || t.expiredSubtitleFallback}</p>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={goHome}
            >
              {t.sendNewFiles}
            </button>
          </section>
        )}

        {screen === 'loading' && (
          <section className="card">
            <p className="card-subtitle">{t.loadingTransfer}</p>
          </section>
        )}
      </main>

      <footer className="app-footer">
        <span>{t.brandName}</span>
        <span>·</span>
        <span>{t.footerTemporaryFiles}</span>
        <span>·</span>
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            goHome();
          }}
        >
          {t.footerNewTransfer}
        </a>
      </footer>
    </div>
  );
}