// Свои герои игрока и сундук скинов — одно окно (просьбы 18.12: «выбрать героев из пула трёх персонажей, на которых ты
// чаще всего играешь, чтобы капитану было легче…» и «предлагать крутануть сундук быстренько, прям в том же интерфейсе,
// выбить скин и по желанию его поставить»). Герои — POST /me {mains}, сундук — POST /skins {do: open|wear}.
// Скины и их картинки — из колеса хаоса aliveenjoyer (assets/skins/<id>.webp и <id>-big.webp), каталог — server/skins.py.
import { call, meta } from './api.js?v=20261218203134';
import { modal, head, esc, $, toast, oops } from './ui.js?v=20261218203134';
import { user, setUser } from './auth.js?v=20261218203134';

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
    const got = last && SKINS[last.skin];
    const worn = got && me2.worn && me2.worn[got[0]] === last.skin;
    box.innerHTML = `<div class="ch-head"><div><h3>Сундук скинов</h3>
        <p class="dim">${n ? `Открытий: <b class="num">${n}</b> · за каждую победу на кастомках — ещё один` : 'Сундуков нет: новый — за каждую победу на кастомках'}</p></div>
        <button class="btn ${last ? '' : 'primary'}" id="ch-open" ${n && !busy ? '' : 'disabled'}>${busy ? 'Открываю…' : 'Открыть сундук'}</button></div>
      ${got ? `<div class="ch-got ${got[2]}"><img src="${skinSrc(last.skin, true)}" alt="">
        <div class="ch-info"><span class="ch-r">${RARITY[got[2]]}${last.dupe ? ' · повторка' : ''}</span><b>${esc(got[1])}</b>
          <span class="dim">${esc(heroName(got[0]))}</span>
          <div class="row">${worn ? `<button class="btn" data-wear="${last.skin}" data-on="0">Снять</button><span class="dim">Надет</span>`
            : `<button class="btn primary" data-wear="${last.skin}" data-on="1">Надеть на ${esc(heroName(got[0]))}</button>`}</div></div></div>` : ''}
      ${owned.length ? `<div class="ch-own">${owned.map((s) => {
          const on = me2.worn && me2.worn[SKINS[s][0]] === s;
          return `<button class="ch-sk ${SKINS[s][2]} ${on ? 'on' : ''}" data-wear="${s}" data-on="${on ? 0 : 1}" title="${esc(heroName(SKINS[s][0]))} · ${esc(SKINS[s][1])} — ${on ? 'снять' : 'надеть'}"><img src="${skinSrc(s)}" alt=""></button>`;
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
      return;
    }
    if (e.target.closest('#ch-open') && !busy) {
      busy = true;
      drawChest();
      try {
        const [d] = await Promise.all([call('/skins', { do: 'open', rid: rid() }), new Promise((r) => setTimeout(r, 650))]);
        setUser(d.me);
        last = d.result;
      } catch (err) { oops(err); }
      busy = false;
      draw();
      const g = $('.ch-got', m.el);
      if (g) g.classList.add('pop');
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
