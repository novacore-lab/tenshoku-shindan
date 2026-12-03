(() => {
  const memo = document.querySelector('#consultation-memo');
  const button = document.querySelector('#copy-consultation-memo');
  const status = document.querySelector('#consultation-memo-status');

  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(memo.value);
    } catch {
      memo.focus();
      memo.select();
      status.textContent = 'メモを選択しました。端末のコピー操作でコピーできます。';
      return;
    }
    status.textContent = '面談メモをコピーしました。';
    document.dispatchEvent(new Event('career-consultation-memo-copied'));
  });
  button.hidden = false;
})();
