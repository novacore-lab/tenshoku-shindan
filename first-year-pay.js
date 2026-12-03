(() => {
  const calculator = document.querySelector('#first-year-pay-calculator');
  if (!calculator) return;

  const form = calculator.querySelector('form');
  const result = form.querySelector('output');
  const next = calculator.querySelector('#first-year-pay-next');
  const memo = calculator.querySelector('#first-year-pay-memo');
  const copy = calculator.querySelector('#copy-first-year-pay-memo');
  const copyStatus = calculator.querySelector('#first-year-pay-copy-status');
  const offers = Array.from(form.querySelectorAll('fieldset'));
  const formatYen = amount => amount.toLocaleString('ja-JP') + '円';

  function readInteger(input, maximum) {
    const number = input.valueAsNumber;
    return Number.isInteger(number) && number >= 0 && number <= maximum ? number : null;
  }

  function firstYear(fieldset) {
    const months = readInteger(fieldset.querySelector('[data-pay-months]'), 12);
    if (months === null) return null;

    const maximum = 99999999;
    const trial = months > 0 ? readInteger(fieldset.querySelector('[data-pay-trial]'), maximum) : 0;
    const regular = months < 12 ? readInteger(fieldset.querySelector('[data-pay-regular]'), maximum) : 0;
    const bonusInput = fieldset.querySelector('[data-pay-bonus]');
    const bonus = bonusInput.value === '' && !bonusInput.validity.badInput ? 0 : readInteger(bonusInput, maximum);
    if ([trial, regular, bonus].includes(null)) return null;

    return trial * months + regular * (12 - months) + bonus;
  }

  function clearMemo() {
    memo.value = '';
    copyStatus.textContent = '';
    next.hidden = true;
  }

  copy.addEventListener('click', async () => {
    const draft = memo.value;
    if (next.hidden || !draft) return;
    try {
      await navigator.clipboard.writeText(draft);
      if (memo.value === draft) copyStatus.textContent = '相談メモをコピーしました。';
    } catch {
      if (memo.value !== draft) return;
      memo.focus();
      memo.select();
      copyStatus.textContent = 'メモを選択しました。端末のコピー操作で取り出せます。';
    }
  });

  form.addEventListener('input', () => {
    result.textContent = '';
    clearMemo();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const [first, second] = offers.map(firstYear);
    if (first === null || second === null) {
      result.textContent = '試用期間は0〜12か月で、該当する月給と賞与は0〜99,999,999円の整数で入力してください。';
      clearMemo();
      return;
    }
    const difference = first === second ? '初年度の給与は同じです。'
      : `求人${first > second ? 'A' : 'B'}の初年度の給与が${formatYen(Math.abs(first - second))}多い試算です。`;
    result.textContent = `求人A ${formatYen(first)}、求人B ${formatYen(second)}。${difference}`;
    memo.value = [
      '飲食求人の初年度給与（入社から12か月・控除前の試算）',
      `求人A：${formatYen(first)}／求人B：${formatYen(second)}`,
      '金額が未入力の賞与は試算に含めていません。',
      '確認したいこと',
      '・試用期間中と終了後の基本給、手当の内訳',
      '・固定残業代の金額・時間数と、超過分の支給方法',
      '・入社予定月で初回の賞与の対象になるか、支給額の目安',
    ].join('\n');
    copyStatus.textContent = '';
    next.hidden = false;
    document.dispatchEvent(new Event('first-year-pay-calculated'));
  });
  function openFromDirectLink() {
    if (window.location.hash === '#first-year-pay' || window.location.hash === '#first-year-pay-calculator') {
      calculator.open = true;
    }
  }
  window.addEventListener('hashchange', openFromDirectLink);
  openFromDirectLink();
  calculator.hidden = false;
})();
