(() => {
  const form = document.getElementById('shift-form');
  const end = document.getElementById('shift-end');
  const extra = document.getElementById('shift-extra');
  const commute = document.getElementById('shift-commute');
  const platform = document.getElementById('shift-platform');
  const train = document.getElementById('shift-train-time');
  const trainDay = document.getElementById('shift-train-day');
  const result = document.getElementById('shift-result');
  const next = document.getElementById('shift-next');
  const target = document.getElementById('shift-target');
  const osakaNext = document.getElementById('shift-osaka-next');
  const osaka = osakaNext !== null && new URLSearchParams(location.search).get('area') === 'osaka';
  const regionLink = document.getElementById('shift-region-link');
  const memo = document.getElementById('shift-consult-memo');
  const copy = document.getElementById('shift-copy-memo');
  const copyStatus = document.getElementById('shift-copy-status');
  if (osaka) {
    osakaNext.hidden = false;
    regionLink.textContent = '地域別の無料相談先も見る（PR）';
  }

  function minutes(value) {
    const [hour, minute] = value.split(':').map(Number);
    return hour * 60 + minute;
  }

  function clock(total) {
    const day = Math.floor(total / 1440);
    const withinDay = ((total % 1440) + 1440) % 1440;
    const hour = Math.floor(withinDay / 60);
    const minute = withinDay % 60;
    const date = day === 0 ? '' : day === 1 ? '翌日' : day === -1 ? '前日' :
      day > 0 ? `${day}日後の` : `${-day}日前の`;
    return `${date}${hour}時${String(minute).padStart(2, '0')}分`;
  }

  function hideMemo() {
    next.hidden = true;
    target.textContent = '';
    memo.value = '';
    copyStatus.textContent = '';
  }

  function showMemo(exitTime) {
    const workplace = osaka ? '大阪市［区・最寄り駅を記入］' : '［記入］';
    memo.value = `希望勤務地・駅：${workplace}\n退勤の目安：${clock(exitTime)}までに店を出られる働き方を相談したいです。\n連絡を確認しやすい時間帯：［記入］`;
    next.hidden = false;
  }

  copy.addEventListener('click', async () => {
    const draft = memo.value;
    if (next.hidden || !draft) return;
    try {
      await navigator.clipboard.writeText(draft);
      if (memo.value === draft) copyStatus.textContent = 'コピーしました。［記入］を差し替えて使えます。';
    } catch {
      if (memo.value !== draft) return;
      memo.focus();
      memo.select();
      copyStatus.textContent = 'メモを選択しました。端末のコピー操作で取り出せます。';
    }
  });

  form.addEventListener('input', () => {
    result.textContent = '';
    hideMemo();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    hideMemo();
    const departure = minutes(end.value) + extra.valueAsNumber;
    const arrival = departure + commute.valueAsNumber;
    if (!form.checkValidity() || !Number.isSafeInteger(departure) || !Number.isSafeInteger(arrival)) {
      result.textContent = '終了時刻と、追加・通勤時間を確認してください。';
      return;
    }
    const home = `お店を出る目安は${clock(departure)}、到着の目安は${clock(arrival)}です。`;
    const comparingTrain = Boolean(platform.value || train.value);
    if (!comparingTrain) {
      result.textContent = home;
      showMemo(departure);
    } else {
      const stationArrival = departure + platform.valueAsNumber;
      const trainDeparture = minutes(train.value) + 1440 * Number(trainDay.value);
      const margin = trainDeparture - stationArrival;
      if (!platform.value || !train.value || !Number.isSafeInteger(stationArrival) || !Number.isSafeInteger(margin)) {
        result.textContent = `${home} 終電との比較には、ホームまでの分数と発車時刻を両方入れてください。`;
        showMemo(departure);
        document.dispatchEvent(new Event('shift-calculated'));
        return;
      }
      const trainResult = margin > 0 ? `終電まで${margin}分あります。` : margin === 0 ? '終電と同時刻で、乗車の余裕はありません。' : `終電の発車より${-margin}分遅い見込みです。`;
      result.textContent = `${home} ホームに着く目安は${clock(stationArrival)}。${trainResult}`;
      const latestExit = trainDeparture - platform.valueAsNumber - 10;
      const latestShift = latestExit - extra.valueAsNumber;
      if (Number.isSafeInteger(latestShift)) {
        target.textContent = `終電の10分前にホームに着くには、お店を出るのは${clock(latestExit)}まで、シフト表の終了は${clock(latestShift)}までが目安です。相談するときは、希望の店舗や駅と併せてこの時刻を伝えられます。`;
        showMemo(latestExit);
      }
    }
    document.dispatchEvent(new Event('shift-calculated'));
  });
  form.querySelector('button').disabled = false;
})();
