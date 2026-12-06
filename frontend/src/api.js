/* ==========================================================================
   1. Upload de transferência (XMLHttpRequest com suporte a cancelamento)
   ========================================================================== */

export function createTransfer(files, expiration, onProgress, onXhrReady) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();

    files.forEach((file) => formData.append('files', file));
    formData.append('expiration', expiration);

    if (typeof onXhrReady === 'function') {
      onXhrReady(xhr);
    }

    const clearXhrRef = () => {
      if (typeof onXhrReady === 'function') {
        onXhrReady(null);
      }
    };

    xhr.open('POST', '/api/transfers');

    if (xhr.upload && typeof onProgress === 'function') {
      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) {
          onProgress(event.loaded, event.total);
        }
      });
    }

    xhr.addEventListener('load', () => {
      clearXhrRef();
      let data = null;
      try {
        data = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch (_) {
        data = null;
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data);
      } else {
        const err = new Error((data && data.message) || 'Falha ao enviar os ficheiros.');
        err.status = xhr.status;
        err.data = data;
        reject(err);
      }
    });

    xhr.addEventListener('error', () => {
      clearXhrRef();
      const err = new Error('A ligação com o servidor caiu durante a transferência.');
      err.isNetworkError = true;
      reject(err);
    });

    xhr.addEventListener('abort', () => {
      clearXhrRef();
      const err = new Error('Envio cancelado.');
      err.isAborted = true;
      reject(err);
    });

    xhr.send(formData);
  });
}

/* ==========================================================================
   2. Consulta, download, exclusão e denúncia
   ========================================================================== */

export async function getTransfer(transferId) {
  const response = await fetch('/api/transfers/' + encodeURIComponent(transferId));
  let data = null;
  try {
    data = await response.json();
  } catch (_) {
    data = null;
  }

  if (!response.ok) {
    const err = new Error((data && data.message) || 'Transferência indisponível.');
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export function getFileDownloadUrl(transferId, fileId) {
  return (
    '/api/transfers/' +
    encodeURIComponent(transferId) +
    '/files/' +
    encodeURIComponent(fileId)
  );
}

export async function deleteTransfer(transferId, deleteToken) {
  const response = await fetch('/api/transfers/' + encodeURIComponent(transferId), {
    method: 'DELETE',
    headers: {
      'X-Delete-Token': deleteToken
    }
  });

  if (!response.ok) {
    let data = null;
    try {
      data = await response.json();
    } catch (_) {}
    const err = new Error((data && data.message) || 'Não foi possível excluir a transferência.');
    err.status = response.status;
    throw err;
  }
}

export async function reportTransfer(transferId) {
  const response = await fetch(
    '/api/transfers/' + encodeURIComponent(transferId) + '/report',
    { method: 'POST' }
  );

  if (!response.ok) {
    let data = null;
    try {
      data = await response.json();
    } catch (_) {}
    const err = new Error((data && data.message) || 'Não foi possível registar a denúncia.');
    err.status = response.status;
    throw err;
  }
}