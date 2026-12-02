(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const symbols = ['✦', '7', '♦', '♠', '♣', '●'];
  const prizes = [10, 5, 25, 0, 15, 5, 50, 5];
  const state = { balance: 100, wheelSpins: 0, spins: 0 };
  let saving = false;
  let toastTimer;

  function notify(message) {
    const toast = $('toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
  }
  function updateBalance() { $('balance').textContent = String(state.balance); }
  async function persist() {
    try {
      if (!window.gryphon?.storage) return;
      saving = true;
      await window.gryphon.storage.set('lucky-club-state', { balance: state.balance, wheelSpins: state.wheelSpins, spins: state.spins });
      saving = false;
    } catch (error) {
      saving = false;
      notify('Не удалось сохранить прогресс. Игры доступны, но жетоны могут не сохраниться.');
    }
  }
  async function restore() {
    try {
      const saved = await window.gryphon?.storage?.get('lucky-club-state');
      if (!saved || typeof saved !== 'object') return;
      if (Number.isSafeInteger(saved.balance) && saved.balance >= 0 && saved.balance <= 1000000) state.balance = saved.balance;
      if (Number.isSafeInteger(saved.wheelSpins) && saved.wheelSpins >= 0) state.wheelSpins = saved.wheelSpins;
      if (Number.isSafeInteger(saved.spins) && saved.spins >= 0) state.spins = saved.spins;
      updateBalance();
      if (state.wheelSpins > 0) $('wheelFeedback').textContent = 'Колесо уже крутилось в этой сессии.';
    } catch (_) { notify('Прогресс не загрузился — играем с новым счётом.'); }
  }
  const randomInt = (max) => Math.floor(Math.random() * max);

  $('spinBtn').addEventListener('click', () => {
    if (saving || $('spinBtn').disabled) return;
    if (state.balance < 5) { notify('Не хватает жетонов для спина.'); return; }
    const btn = $('spinBtn'), reels = $('reels');
    btn.disabled = true; state.balance -= 5; state.spins++; updateBalance();
    const reelEls = [ $('reel1'), $('reel2'), $('reel3') ];
    reelEls.forEach(el => el.parentElement.classList.add('spinning'));
    const result = reelEls.map(() => symbols[randomInt(symbols.length)]);
    result.forEach((symbol, i) => setTimeout(() => {
      reelEls[i].textContent = symbol;
      reelEls[i].parentElement.classList.remove('spinning');
      if (i === 2) {
        let prize = 0;
        if (result[0] === result[1] && result[1] === result[2]) prize = 50;
        else if (result[0] === result[1] || result[1] === result[2] || result[0] === result[2]) prize = 10;
        state.balance += prize; updateBalance();
        $('slotFeedback').textContent = prize ? `Совпадение! +${prize} жетонов` : 'В этот раз без совпадений. Попробуй ещё!';
        persist(); btn.disabled = false;
      }
    }, 350 + i * 400));
  });

  $('wheelBtn').addEventListener('click', () => {
    if (state.wheelSpins > 0) { notify('Колесо можно крутить один раз за загрузку страницы.'); return; }
    const btn = $('wheelBtn'); btn.disabled = true; state.wheelSpins++;
    const index = randomInt(prizes.length), degrees = 360 * 5 + (360 - index * 45 - 22.5);
    $('wheel').style.transform = `rotate(${degrees}deg)`;
    setTimeout(() => {
      const prize = prizes[index]; state.balance += prize; updateBalance();
      $('wheelFeedback').textContent = prize ? `Твой приз: +${prize} жетонов!` : 'Сегодня без приза — удача вернётся!';
      persist();
    }, 3050);
  });

  $('drawBtn').addEventListener('click', () => {
    const names = $('participants').value.split(/[\n,;]+/).map(name => name.trim()).filter(Boolean);
    const count = Number.parseInt($('winnerCount').value, 10);
    if (!names.length) { $('winners').textContent = 'Добавь хотя бы одного участника.'; return; }
    if (!Number.isInteger(count) || count < 1) { $('winners').textContent = 'Укажи количество победителей от 1.'; return; }
    const unique = [...new Set(names)];
    if (count > unique.length) { $('winners').textContent = `Уникальных участников: ${unique.length}. Уменьши число победителей.`; return; }
    for (let i = unique.length - 1; i > 0; i--) { const j = randomInt(i + 1); [unique[i], unique[j]] = [unique[j], unique[i]]; }
    const selected = unique.slice(0, count);
    $('winners').innerHTML = '<strong>ПОБЕДИТЕЛЬ' + (count > 1 ? 'И' : '') + '</strong><br>' + selected.map((name, i) => `${i + 1}. ${escapeHtml(name)}`).join('<br>');
  });
  function escapeHtml(value) {
    return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  }
  restore();
})();
