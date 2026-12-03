(() => {
  const calculator = document.querySelector('#first-year-pay-calculator');
  if (!calculator) return;

  const form = calculator.querySelector('form');
  const result = form.querySelector('output');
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

  form.addEventListener('input', () => { result.textContent = ''; });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const [first, second] = offers.map(firstYear);
    if (first === null || second === null) {
      result.textContent = '試用期間は0〜12か月で、該当する月給と賞与は0〜99,999,999円の整数で入力してください。';
      return;
    }
    const difference = first === second ? '初年度の給与は同じです。'
      : `求人${first > second ? 'A' : 'B'}の初年度の給与が${formatYen(Math.abs(first - second))}多い試算です。`;
    result.textContent = `求人A ${formatYen(first)}、求人B ${formatYen(second)}。${difference}`;
  });
  calculator.hidden = false;
})();
