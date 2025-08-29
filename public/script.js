const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');

/**
 * Mengubah teks Markdown dasar menjadi HTML yang aman untuk ditampilkan.
 * Fungsi ini mendukung:
 * - Blok kode (```)
 * - Kode inline (`)
 * - Teks tebal (**)
 * - Daftar/list (* atau -)
 * @param {string} text Teks mentah dari AI.
 * @returns {string} HTML yang sudah diformat dan aman.
 */
function renderMarkdown(text) {
  // Fungsi untuk escape HTML demi keamanan
  const escapeHtml = (str) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');

  // 1. Pisahkan teks berdasarkan blok kode (```...```) untuk diproses secara terpisah.
  const parts = text.split(/(```[\s\S]*?```)/g);

  const htmlParts = parts.map((part, index) => {
    // Jika bagian ini adalah blok kode (berada di indeks ganjil)
    if (index % 2 === 1) {
      // Ambil kode dari dalam ```...```
      const code = part.replace(/^```\s*|```\s*$/g, '');
      return `<pre><code>${escapeHtml(code)}</code></pre>`;
    }

    // Untuk bagian selain blok kode, proses Markdown inline lainnya.
    let html = escapeHtml(part);
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/`([^`]+?)`/g, '<code>$1</code>');
    html = html.replace(/^\s*([*-])\s+(.*)/gm, '<li>$2</li>');
    html = html.replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>');
    html = html.replace(/<\/ul>\s*<ul>/g, '');
    return html.trim().replace(/\n/g, '<br />');
  });

  return htmlParts.join('');
}

form.addEventListener('submit', async function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  appendMessage('user', userMessage);
  input.value = '';

  // Buat placeholder untuk respons bot dan tampilkan pesan "thinking..."
  const botMessageElement = document.createElement('div');
  botMessageElement.classList.add('message', 'bot');
  botMessageElement.innerHTML = '<em>Gemini is thinking...</em>';
  chatBox.appendChild(botMessageElement);
  chatBox.scrollTop = chatBox.scrollHeight;

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: userMessage }],
      }),
    });

    if (!response.ok) {
      throw new Error('Network response was not ok.');
    }

    const data = await response.json();

    if (data && data.result) {
      // Perbarui placeholder dengan respons AI yang sudah diformat
      botMessageElement.innerHTML = renderMarkdown(data.result);
    } else {
      // Tangani kasus jika respons OK tapi tidak ada `result`
      botMessageElement.textContent = 'Sorry, no response received.';
    }
  } catch (error) {
    console.error('Error fetching chat response:', error);
    // Perbarui placeholder dengan pesan error
    botMessageElement.textContent = 'Failed to get response from server.';
  } finally {
    // Pastikan chat box scroll ke bawah setelah pesan final ditampilkan
    chatBox.scrollTop = chatBox.scrollHeight;
  }
});

function appendMessage(sender, text) {
  const msg = document.createElement('div');
  msg.classList.add('message', sender);
  msg.textContent = text;
  chatBox.appendChild(msg);
  chatBox.scrollTop = chatBox.scrollHeight;
}
