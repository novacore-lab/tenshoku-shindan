(() => {
  function bindCopy(memo, button, status, label, onCopied) {
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(memo.value);
      } catch {
        memo.focus();
        memo.select();
        status.textContent = label + 'を選択しました。端末のコピー操作でコピーできます。';
        return;
      }
      status.textContent = label + 'をコピーしました。';
      onCopied();
    });
    button.hidden = false;
  }

  const memo = document.querySelector('#consultation-memo');
  if (memo) {
    bindCopy(memo, document.querySelector('#copy-consultation-memo'), document.querySelector('#consultation-memo-status'),
      '面談メモ', () => document.dispatchEvent(new Event('career-consultation-memo-copied')));
  }

  for (const template of document.querySelectorAll('[data-interview-template]')) {
    bindCopy(template.querySelector('textarea'), template.querySelector('[data-copy-button]'), template.querySelector('[data-copy-status]'),
      '返信例', () => document.dispatchEvent(new CustomEvent('restaurant-interview-template-copied', { detail: template.dataset.interviewTemplate })));
  }
})();
