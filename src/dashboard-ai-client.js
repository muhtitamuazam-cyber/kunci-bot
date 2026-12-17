export async function runAiProviderTest(event, { form, result, refresh, fetchImpl = fetch }) {
  event.preventDefault();
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  result.textContent = 'Menguji provider...';
  try {
    const response = await fetchImpl('/api/ai/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    let payload;
    try { payload = await response.json(); }
    catch { throw new Error(`Respons uji provider tidak valid (HTTP ${response.status}).`); }
    if (!response.ok) throw new Error(payload.error || 'Uji provider gagal.');
    result.textContent = payload.ok
      ? `Provider merespons · ${payload.latencyMs} ms.`
      : 'API key OpenRouter belum dikonfigurasi.';
    try { await refresh(); }
    catch { result.textContent += ' Provider berhasil diuji; ringkasan dashboard gagal diperbarui.'; }
  } catch (error) {
    result.textContent = error.message;
  } finally {
    button.disabled = false;
  }
}
