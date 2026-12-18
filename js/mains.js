// Свои герои игрока и сундук скинов — одно окно (просьбы 18.12: «выбрать героев из пула трёх персонажей, на которых ты
// чаще всего играешь, чтобы капитану было легче…» и «предлагать крутануть сундук быстренько, прям в том же интерфейсе,
// выбить скин и по желанию его поставить»). Герои — POST /me {mains}, сундук — POST /skins {do: open|wear}.
// Скины и их картинки — из колеса хаоса aliveenjoyer (assets/skins/<id>.webp и <id>-big.webp), каталог — server/skins.py.
import { call, meta } from './api.js?v=20261218205304';
import { modal, head, esc, $, toast, oops, plural } from './ui.js?v=20261218205304';
import { user, setUser } from './auth.js?v=20261218205304';

export const RARITY = { silver: 'Серебро', gold: 'Золото', chaos: 'Хаос' };
// каталог для страницы: id скина -> [id героя, название, редкость] (тот же, что server/skins.py)
export const SKINS = {
  apollon: [77, 'Король-солнце', 'chaos'], viskus: [35, 'Золотой слизень', 'chaos'], lesh: [31, 'Ночной цирк', 'chaos'],
  mina: [63, 'Кровавая луна', 'chaos'], selesta: [81, 'Звёздная императрица', 'chaos'],
  abrams: [6, 'Инспектор преисподней', 'gold'], busya: [88, 'Крёстная фея', 'gold'], vayper: [58, 'Нефритовый дракон', 'gold'],
  greyvs: [76, 'Фарфоровая кукла', 'gold'], dinamo: [11, 'Обсерватория', 'gold'], 'dohlyy-denni': [78, 'День мёртвых', 'gold'],
  drifter: [64, 'Кровавый граф', 'gold'], infernus: [1, 'Синее пламя', 'gold'], kaliko: [16, 'Жрица Бастет', 'gold'],
  'ledi-gayst': [4, 'Изумрудная банши', 'gold'], paradoks: [10, 'Часовщица', 'gold'], reyt: [7, 'Червонная королева', 'gold'],
  shiv: [19, 'Якудза-они', 'gold'], yamato: [27, 'Тень сёгуна', 'gold'],
  ayvi: [20, 'Горгулья собора', 'silver'], bibop: [15, 'Заводная игрушка', 'silver'], billi: [72, 'Пустынный изгой', 'silver'],
  varden: [25, 'Королевская гвардия', 'silver'], venator: [65, 'Охотник на чудовищ', 'silver'], viktor: [66, 'Гальваника', 'silver'],
  vindikta: [3, 'Ледяной призрак', 'silver'], violetta: [86, 'Призрак оперы', 'silver'], 'grey-telon': [17, 'Нефритовый лучник', 'silver'],
  dorman: [69, 'Призрак отеля', 'silver'], kelvin: [12, 'Ледяной ярл', 'silver'], makginnis: [8, 'Ас-механик', 'silver'],
  mirazh: [52, 'Джинн пустыни', 'silver'], 'mo-i-krill': [18, 'Короли шахты', 'silver'], peydzh: [67, 'Хранительница архива', 'silver'],
  poket: [50, 'Фантом-вор', 'silver'], rem: [79, 'Повелитель снов', 'silver'], 'ret-king': [84, 'Чумной король', 'silver'],
  seven: [2, 'Грозовой двигатель', 'silver'], 'sestra-herrou': [87, 'Сестра багрового крыла', 'silver'],
  silver: [80, 'Охотница лунного света', 'silver'], sinkler: [60, 'Великий иллюзионист', 'silver'],
  solomon: [85, 'Джазовый профессор', 'silver'], heyz: [13, 'Неоновая тень', 'silver'], hollidey: [14, 'Золотой маршал', 'silver'],
};
export const skinSrc = (sid, big) => `assets/skins/${sid}${big ? '-big' : ''}.webp`;
const heroName = (id) => (meta.byId.get(id) || {}).name || '';

// Иконка своего героя: если на нём надет скин — картинка скина. worn — {id героя: id скина}.
export function mainImg(h, worn, cls) {
  const sid = worn && worn[h];
  if (sid) return `<img class="hero ${cls || ''} skinned" src="${skinSrc(sid)}" alt="" title="${esc(heroName(h))} · ${esc(SKINS[sid] ? SKINS[sid][1] : '')}" loading="lazy">`;
  const x = meta.byId.get(h);
  return x && x.icon ? `<img class="hero ${cls || ''}" src="${esc(x.icon)}" alt="" title="${esc(x.name)}" loading="lazy">` : `<span class="hero ${cls || ''}"></span>`;
}

// Скин в полный размер (его слова 18.12: «чтобы скины можно было посмотреть в фулл сайзе красиво, в качестве»):
// картинка 640×840 на весь экран, редкость, имя, герой; закрывается щелчком, Esc или крестиком.
export function skinViewer(sid, extra) {
  const s = SKINS[sid];
  if (!s) return;
  const el = document.createElement('div');
  el.className = `skview ${s[2]}`;
  el.innerHTML = `<div class="sk-glow"></div><figure><img src="${skinSrc(sid, true)}" alt=""><figcaption>
      <span class="ch-r">${RARITY[s[2]]}</span><b>${esc(s[1])}</b><span class="dim">${esc(heroName(s[0]))}</span>${extra || ''}</figcaption></figure>
    <button class="sk-x" aria-label="Закрыть">×</button>`;
  const close = () => { el.classList.add('out'); document.removeEventListener('keydown', key, true); setTimeout(() => el.remove(), 200); };
  const key = (e) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); } };   // окно «Мои герои» под ним не закрываем
  el.addEventListener('click', (e) => { if (!e.target.closest('button[data-wear]')) close(); });
  document.addEventListener('keydown', key, true);
  document.body.append(el);
  return el;
}

// Открытие сундука сценой (его слова 18.12: «чуть-чуть им дизайн сделать, типа открытие… чтобы не стыдно»): сундук
// трясётся, пока сервер бросает, вспышка цвета редкости, крышка открыта, из света выезжает карточка скина.
// -> Promise: что выпало ({skin, dupe, n}) или null.
function chestScene(request) {
  const el = document.createElement('div');
  el.className = 'chfx';
  el.innerHTML = `<div class="fx-rays"></div><div class="fx-chest"><img class="c-closed" src="assets/chest/closed.webp" alt=""><img class="c-open" src="assets/chest/open.webp" alt=""></div>
    <div class="fx-card"></div><p class="fx-hint">Открываю сундук…</p>`;
  document.body.append(el);
  requestAnimationFrame(() => el.classList.add('in'));
  const done = (out) => { el.classList.add('out'); setTimeout(() => el.remove(), 260); return out; };
  return Promise.all([request(), new Promise((r) => setTimeout(r, 1300))]).then(([d]) => {
    const s = SKINS[d.result.skin];
    el.classList.add('open', s[2]);
    el.querySelector('.fx-hint').textContent = '';
    el.querySelector('.fx-card').innerHTML = `<img src="${skinSrc(d.result.skin, true)}" alt=""><div class="fx-cap"><span class="ch-r">${RARITY[s[2]]}${d.result.dupe ? ' · повторка' : ' · новый скин'}</span>
      <b>${esc(s[1])}</b><span class="dim">${esc(heroName(s[0]))}</span></div>`;
    return new Promise((resolve) => {
      setTimeout(() => {
        el.classList.add('shown');
        el.querySelector('.fx-hint').textContent = 'Нажми, чтобы продолжить';
        const go = () => resolve(done(d));
        el.addEventListener('click', go, { once: true });
        const key = (e) => { if (e.key === 'Escape' || e.key === 'Enter') { e.stopImmediatePropagation(); document.removeEventListener('keydown', key, true); go(); } };
        document.addEventListener('keydown', key, true);
      }, 900);
    });
  }, (err) => { done(null); throw err; });
}

const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');

export function mainsModal(done) {
  const me = user.me;
  if (!me) return;
  let sel = (me.own_mains ? me.mains : []).slice(0, 3);
  let last = null;                 // последний выбитый скин: показываем его, пока не закрыли
  let busy = false;
  const heroes = [...meta.heroes].filter((h) => h.icon || h.card).sort((a, b) => a.name.localeCompare(b.name));
  const m = modal(`${head('Мои герои')}<div class="body mh">
      <p class="dim">Три героя, на которых ты играешь чаще всего. Их видят капитаны, когда набирают команды и драфтят.</p>
      <div class="mpick" id="mn-sel"></div>
      <section class="chest" id="mn-chest"></section>
      <div class="hgrid2" id="mn-grid">${heroes.map((h) => `<button class="hcard" data-h="${h.id}"><img src="${esc(h.card || h.icon)}" alt="" loading="lazy"><span>${esc(h.name)}</span></button>`).join('')}</div></div>
    <footer><button class="btn" data-close>Отмена</button><button class="btn primary" id="mn-save">Сохранить</button></footer>`, { wide: true, onClose: () => { if (done) done(); } });

  const drawSel = () => {
    const me2 = user.me;
    for (const b of m.el.querySelectorAll('[data-h]')) {
      const id = +b.dataset.h;
      const i = sel.indexOf(id);
      b.classList.toggle('sel', i >= 0);
      b.dataset.n = i >= 0 ? i + 1 : '';
      const sid = me2.worn && me2.worn[id];
      const img = $('img', b);
      const want = sid ? skinSrc(sid) : (meta.byId.get(id).card || meta.byId.get(id).icon);
      if (img.getAttribute('src') !== want) img.setAttribute('src', want);
    }
    $('#mn-sel', m.el).innerHTML = [0, 1, 2].map((i) => {
      const h = sel[i];
      return h ? `<span class="mp-on">${mainImg(h, me2.worn)}${esc(heroName(h))}</span>` : `<span class="mp-off">${i + 1}</span>`;
    }).join('');
  };

  const drawChest = () => {
    const me2 = user.me;
    const n = me2.chests || 0;
    const owned = Object.keys(me2.skins || {}).filter((s) => SKINS[s]);
    const box = $('#mn-chest', m.el);
    const need = 3 - sel.length;                       // сундук — только с тремя своими героями (его слова 18.12)
    const got = last && SKINS[last.skin];
    const worn = got && me2.worn && me2.worn[got[0]] === last.skin;
    box.innerHTML = `<div class="ch-head"><div><h3>Сундук скинов</h3>
        <p class="dim">${n ? `Открытий: <b class="num">${n}</b> · ещё сундук — за каждую победу и каждые 10 смертей на кастомках` : 'Сундуков нет: новый — за каждую победу и каждые 10 смертей на кастомках'}${me2.deaths ? ` · до следующего за смерти: ${10 - (me2.deaths % 10)}` : ''}</p></div>
        <button class="btn ${last || need > 0 ? '' : 'primary'}" id="ch-open" ${n && !busy && need <= 0 ? '' : 'disabled'}>${busy ? 'Открываю…' : need > 0 ? `Выбери ещё ${need} ${plural(need, 'героя', 'героев', 'героев')}` : 'Открыть сундук'}</button></div>
      ${need > 0 ? `<p class="ch-lock"><b>Сундук закрыт.</b> Выбери ниже трёх героев, на которых играешь чаще всего, — и открывай. Их увидят капитаны на наборе и драфте.</p>` : ''}
      ${got ? `<div class="ch-got ${got[2]}"><img src="${skinSrc(last.skin, true)}" alt="" data-view="${last.skin}" title="Посмотреть в полный размер">
        <div class="ch-info"><span class="ch-r">${RARITY[got[2]]}${last.dupe ? ' · повторка' : ''}</span><b>${esc(got[1])}</b>
          <span class="dim">${esc(heroName(got[0]))}</span>
          <div class="row">${worn ? `<button class="btn" data-wear="${last.skin}" data-on="0">Снять</button><span class="dim">Надет</span>`
            : `<button class="btn primary" data-wear="${last.skin}" data-on="1">Надеть на ${esc(heroName(got[0]))}</button>`}</div></div></div>` : ''}
      ${owned.length ? `<div class="ch-own">${owned.map((s) => {
          const on = me2.worn && me2.worn[SKINS[s][0]] === s;
          return `<button class="ch-sk ${SKINS[s][2]} ${on ? 'on' : ''}" data-own="${s}" title="${esc(heroName(SKINS[s][0]))} · ${esc(SKINS[s][1])}${on ? ' · надет' : ''}"><img src="${skinSrc(s)}" alt=""></button>`;
        }).join('')}</div>` : ''}`;
  };

  const draw = () => { drawSel(); drawChest(); };

  m.el.addEventListener('click', async (e) => {
    const card = e.target.closest('[data-h]');
    if (card) {
      const id = +card.dataset.h;
      if (sel.includes(id)) sel = sel.filter((x) => x !== id);
      else if (sel.length < 3) sel.push(id);
      else sel = [...sel.slice(1), id];
      drawSel();
      drawChest();
      return;
    }
    if (e.target.closest('#ch-open') && !busy) {
      busy = true;
      drawChest();
      try {
        // выбранные, но ещё не сохранённые герои сохраняем сами: второй кнопки жать не нужно
        const saved = user.me.own_mains ? user.me.mains : [];
        if (sel.length === 3 && (saved.length !== 3 || sel.some((h, i) => h !== saved[i]))) setUser((await call('/me', { mains: sel })).me);
        const d = await chestScene(() => call('/skins', { do: 'open', rid: rid() }));
        if (d) { setUser(d.me); last = d.result; }
      } catch (err) { oops(err); }
      busy = false;
      draw();
      return;
    }
    const big = e.target.closest('[data-view]');
    if (big) { skinViewer(big.dataset.view); return; }
    const own = e.target.closest('[data-own]');
    if (own) {                                         // свой скин: в полный размер, там же «Надеть» / «Снять»
      const sid = own.dataset.own;
      const on = user.me.worn && user.me.worn[SKINS[sid][0]] === sid;
      const v = skinViewer(sid, `<button class="btn ${on ? '' : 'primary'}" data-wear="${sid}" data-on="${on ? 0 : 1}">${on ? 'Снять' : `Надеть на ${esc(heroName(SKINS[sid][0]))}`}</button>`);
      v.addEventListener('click', async (ev) => {
        const b = ev.target.closest('[data-wear]');
        if (!b) return;
        try { const d = await call('/skins', { do: 'wear', skin: sid, on: b.dataset.on === '1' }); setUser(d.me); draw(); toast(b.dataset.on === '1' ? 'Скин надет' : 'Скин снят'); v.click(); } catch (err) { oops(err); }
      });
      return;
    }
    const w = e.target.closest('[data-wear]');
    if (w) {
      try {
        const d = await call('/skins', { do: 'wear', skin: w.dataset.wear, on: w.dataset.on === '1' });
        setUser(d.me);
        draw();
        toast(w.dataset.on === '1' ? 'Скин надет' : 'Скин снят');
      } catch (err) { oops(err); }
    }
  });
  $('#mn-save', m.el).addEventListener('click', async () => {
    try {
      const d = await call('/me', { mains: sel.length ? sel : null });
      setUser(d.me);
      m.close();
      toast(sel.length ? 'Твои герои сохранены' : 'Свои герои убраны');
    } catch (err) { oops(err); }
  });
  draw();
}
