'use strict';
// ===================== ТАЙЛЫ =====================
const T = {GRASS:0,GRASS2:1,DIRT:2,ASPH:3,FLOOR:4,SWAMP:5,WALL:6,TREE:7,BUSH:8,FENCE:9,CAR:10,RUST:11,DEEP:12,RUBBLE:13,CRATE:14,LAB:15,LWALL:16,HEAP:17};
const SOLID = new Set([6,7,9,10,12,14,16,17]);
const BLOCKSHOT = new Set([6,7,10,14,16,17]);
const TS = 32;

// ===================== ПРЕДМЕТЫ =====================
const ITEMS = {
  // оружие
  pm:   {n:'ПМ', t:'weapon', dmg:20, rate:0.3, mag:8, ammo:'a9', spread:0.05, range:430, reload:1.3, price:300, snd:'pistol'},
  toz:  {n:'Обрез ТОЗ-34', t:'weapon', dmg:13, pellets:8, rate:0.55, mag:2, ammo:'a12', spread:0.2, range:250, reload:1.8, price:800, snd:'shotgun'},
  aksu: {n:'АКС-74У', t:'weapon', dmg:17, rate:0.095, mag:30, ammo:'a545', spread:0.085, range:480, reload:2.0, price:2600, auto:1, snd:'rifle'},
  ak:   {n:'АК-74', t:'weapon', dmg:23, rate:0.1, mag:30, ammo:'a545', spread:0.055, range:620, reload:2.2, price:5200, auto:1, snd:'rifle'},
  vss:  {n:'ВСС «Винторез»', t:'weapon', dmg:38, rate:0.14, mag:20, ammo:'a939', spread:0.03, range:650, reload:2.2, price:9000, auto:1, snd:'silenced'},
  svd:  {n:'СВД', t:'weapon', dmg:85, rate:0.85, mag:10, ammo:'a762', spread:0.008, range:950, reload:2.6, price:10000, snd:'sniper'},
  pkm:  {n:'ПКМ', t:'weapon', dmg:30, rate:0.085, mag:100, ammo:'a762', spread:0.08, range:700, reload:4.2, price:16000, auto:1, snd:'heavy'},
  // патроны (цена за пачку, pack — сколько в пачке)
  a9:   {n:'Патроны 9×18', t:'ammo', price:60, pack:16},
  a12:  {n:'Патроны 12×70', t:'ammo', price:80, pack:10},
  a545: {n:'Патроны 5.45×39', t:'ammo', price:150, pack:30},
  a939: {n:'Патроны 9×39', t:'ammo', price:300, pack:20},
  a762: {n:'Патроны 7.62×54', t:'ammo', price:350, pack:20},
  // медицина и еда
  bandage:{n:'Бинт', t:'med', hp:15, price:90, d:'+15 здоровья'},
  medkit: {n:'Аптечка', t:'med', hp:55, price:400, d:'+55 здоровья'},
  armymed:{n:'Армейская аптечка', t:'med', hp:100, rad:-10, price:900, d:'Полное лечение'},
  antirad:{n:'Антирад', t:'med', rad:-70, price:350, d:'−70 радиации'},
  vodka:  {n:'Горилка «Полынь»', t:'med', rad:-30, drunk:1, price:150, d:'−30 радиации, шатает'},
  food:   {n:'Консервы «Завтрак туриста»', t:'med', hp:10, stam:30, price:70, d:'+10 здоровья'},
  salo:   {n:'Сало с чесноком', t:'med', hp:14, stam:35, price:90, d:'+14 здоровья, бодрит'},
  bread:  {n:'Буханка хлеба', t:'med', hp:6, stam:20, price:40, d:'+6 здоровья'},
  energy: {n:'Энергетик «Вспых»', t:'med', stam:100, boost:30, price:200, d:'Выносливость на 30 с'},
  f1:     {n:'Граната Ф-1', t:'gren', price:250, d:'Радиус ~8 м. Кнопка с гранатой на экране'},
  // броня
  jacket: {n:'Кожаная куртка', t:'armor', arm:0.1, radp:0.05, psip:0, price:500},
  strider:{n:'Комбинезон «Странник»', t:'armor', arm:0.25, radp:0.35, psip:0.05, price:3500},
  volny:  {n:'Комбинезон Вольных', t:'armor', arm:0.32, radp:0.45, psip:0.1, price:6000},
  orderarm:{n:'Броня Ордена', t:'armor', arm:0.42, radp:0.3, psip:0.3, price:9000},
  heavy:  {n:'Тяжёлый бронекостюм', t:'armor', arm:0.6, radp:0.55, psip:0.15, slow:0.85, price:22000},
  // артефакты: regen (хп/с), rad (рад/с, отриц.=выводит), arm (защита), stam (множ. регена), psip
  tear:   {n:'Янтарная слеза', t:'art', regen:0.6, rad:0.25, price:1800, d:'Лечит раны, слабо фонит'},
  fang:   {n:'Ржавый клык', t:'art', arm:0.12, rad:0.2, price:2200, d:'Защита от пуль и когтей'},
  pulsar: {n:'Пульсар', t:'art', stam:0.8, price:1400, d:'Ускоряет восстановление сил'},
  bubble: {n:'Пузырь', t:'art', rad:-0.7, price:2600, d:'Выводит радиацию'},
  shell:  {n:'Скорлупа', t:'art', arm:0.07, rad:-0.15, price:2000, d:'Лёгкая защита, чистит фон'},
  thorn:  {n:'Терновник', t:'art', regen:-0.25, arm:0.18, price:2400, d:'Сильная защита, но ранит'},
  core:   {n:'Сердцевина', t:'art', regen:1.0, arm:0.15, psip:0.3, price:12000, d:'Осколок Сердца Зоны'},
  // части мутантов
  dogtail:{n:'Хвост слепого пса', t:'junk', price:120},
  hoof:   {n:'Копыто кабана', t:'junk', price:300},
  claw:   {n:'Коготь прыгуна', t:'junk', price:400},
  shadeye:{n:'Глаз Тени', t:'junk', price:1500},
  // квестовые
  backpack:{n:'Рюкзак Шнурка', t:'quest'},
  keycard: {n:'Ключ-карта «Полюс»', t:'quest'},
  flash:   {n:'Флешка Хромого', t:'quest'},
  lispda:  {n:'ПДА Лиса', t:'quest'},
  part:    {n:'Резонатор глушителя', t:'quest'},
  helm:    {n:'Пси-шлем', t:'quest', d:'Защищает от пси-излучения'},
  secach:  {n:'Клык Старого секача', t:'quest'},
  parcel:  {n:'Посылка курьера', t:'quest'},
  doc:     {n:'Документы «Полюса»', t:'quest'},
  ppda:    {n:'ПДА патрульного', t:'quest'},
  det2:    {n:'Детектор «Сова»', t:'quest', d:'Чует артефакты вдвое дальше'},
};

// ===================== СУЩЕСТВА =====================
// fac: player, loner, free, bandit, army, zombie, order, mutant
const ET = {
  dog:   {n:'Слепой пёс', fac:'mutant', hp:32, r:10, spd:150, melee:9, atk:0.7, sight:360, col:'#6b5845', body:'dog', loot:[['dogtail',0.6]]},
  boar:  {n:'Кабан', fac:'mutant', hp:120, r:15, spd:90, melee:22, atk:1.2, sight:320, col:'#4f3d2f', body:'boar', charge:1, loot:[['hoof',0.7]]},
  secach:{n:'Старый секач', fac:'mutant', hp:520, r:20, spd:95, melee:32, atk:1.1, sight:380, col:'#3b2a20', body:'boar', charge:1, boss:1, loot:[['secach',1],['hoof',1]]},
  jumper:{n:'Прыгун', fac:'mutant', hp:70, r:11, spd:110, melee:14, atk:0.8, sight:340, col:'#7a7462', body:'jumper', leap:1, loot:[['claw',0.6]]},
  shade: {n:'Тень', fac:'mutant', hp:150, r:13, spd:165, melee:24, atk:0.9, sight:400, col:'#a0b0b8', body:'shade', invis:1, loot:[['shadeye',0.5]]},
  shadeboss:{n:'Хозяйка подвала', fac:'mutant', hp:700, r:17, spd:175, melee:30, atk:0.8, sight:500, col:'#c0d0d8', body:'shade', invis:1, boss:1, loot:[['shadeye',1],['shadeye',1]]},
  guardian:{n:'Страж Сердца', fac:'mutant', hp:3200, r:34, spd:70, melee:40, atk:1.2, sight:700, col:'#6a2a4a', body:'guardian', boss:1, armor:0.2, loot:[['core',1]]},
  bandit:{gear:'hood', n:'Бандит', fac:'bandit', hp:70, r:11, spd:88, wpn:['pm','pm','toz','aksu'], acc:2.4, dmgm:0.55, react:0.6, sight:420, col:'#3a3530', hood:'#1d1b19', money:[40,200], loot:[['bandage',0.25],['vodka',0.15],['bread',0.25],['salo',0.12],['f1',0.1]]},
  hromoy:{gear:'hood', n:'Хромой', fac:'bandit', hp:340, r:13, spd:80, wpn:['aksu'], acc:1.8, dmgm:0.6, react:0.4, sight:480, col:'#2a2622', hood:'#5a1d1d', boss:1, money:[800,800], loot:[['keycard',1],['flash',1],['aksu',1],['medkit',1]]},
  army:  {gear:'helmet', n:'Военный', fac:'army', hp:100, r:11, spd:85, wpn:['aksu','ak'], acc:1.6, dmgm:0.55, react:0.45, sight:480, col:'#4b5232', hood:'#2f3420', armor:0.25, money:[80,250], loot:[['medkit',0.3],['bandage',0.3],['food',0.3],['f1',0.35]]},
  zombie:{gear:'rag', n:'Зомбированный', fac:'zombie', hp:85, r:11, spd:42, wpn:['pm','ak','toz'], acc:3.2, dmgm:0.5, react:1.0, sight:360, col:'#4a4d3c', hood:'#2a2c22', money:[0,60], loot:[['bread',0.2],['vodka',0.2]]},
  order: {gear:'visor', n:'Боец Ордена', fac:'order', hp:115, r:11, spd:90, wpn:['ak','ak','vss','pkm'], acc:1.35, dmgm:0.5, react:0.4, sight:520, col:'#d8d4c8', hood:'#6d6450', armor:0.3, money:[100,400], loot:[['medkit',0.35],['antirad',0.25],['armymed',0.07],['f1',0.3]]},
  osniper:{gear:'visor', n:'Снайпер Ордена', fac:'order', hp:90, r:11, spd:70, wpn:['svd'], acc:1.0, dmgm:0.42, react:1.1, sight:800, col:'#cfcab8', hood:'#6d6450', armor:0.2, money:[150,400], loot:[['antirad',0.3]]},
  hawk:  {n:'Ястреб', fac:'order', hp:240, r:11, spd:70, wpn:['svd'], acc:0.7, dmgm:0.5, react:0.8, sight:900, col:'#e8e4d4', hood:'#8a3020', armor:0.3, gear:'visor', money:[1500,1500], loot:[['svd',1],['a762',1]]},
  // дружественные
  loner: {gear:'hood', n:'Сталкер', fac:'loner', hp:100, r:11, spd:80, wpn:['pm','toz','aksu'], acc:1.6, dmgm:0.6, react:0.5, sight:420, col:'#5a5440', hood:'#3d3a2b', money:[0,0], loot:[]},
  free:  {gear:'mask', n:'Вольный', fac:'free', hp:120, r:11, spd:80, wpn:['ak','aksu'], acc:1.4, dmgm:0.6, react:0.4, sight:460, col:'#3f5a3a', hood:'#2a3d27', money:[0,0], loot:[]},
  lis:   {gear:'hood', n:'Лис', fac:'loner', hp:9999, r:11, spd:0, wpn:['pm'], col:'#6a5a3a', hood:'#8a6a20', money:[0,0], loot:[]},
};
const HOSTILE = {
  player:['bandit','army','zombie','order','mutant'],
  loner: ['bandit','zombie','order','mutant'],
  free:  ['bandit','zombie','order','mutant','army'],
  bandit:['player','loner','free','mutant','army'],
  army:  ['player','bandit','zombie','mutant','free','order'],
  zombie:['player','loner','free','bandit','army','mutant'],
  order: ['player','loner','free','bandit','army','mutant'],
  mutant:['player','loner','free','bandit','army','zombie','order'],
};
function hostile(a,b){ return HOSTILE[a] && HOSTILE[a].indexOf(b) >= 0; }

// ===================== СЮЖЕТ =====================
const MAIN = [
  {d:'Найти торговца Тараса в бункере деревни Ветрянка', loc:'cordon', x:19, y:49},
  {d:'Зачистить старую ферму от слепых псов', loc:'cordon', x:59, y:29, cnt:'farmdogs', need:6},
  {d:'Вернуться к Тарасу за наградой и сведениями о Лисе', loc:'cordon', x:19, y:49},
  {d:'Найти Бороду на базе Вольных в Ржавом поле', loc:'junk', x:13, y:57},
  {d:'Разгромить логово Хромого в ангаре и забрать ключ-карту', loc:'junk', x:54, y:15},
  {d:'Спуститься в подвал НИИ «Полюс»', loc:'nii', x:30, y:17},
  {d:'Найти следы Лиса в секторе 4', loc:'lab', x:44, y:5},
  // ---- часть 2
  {d:'Добраться до лагеря Вольных на Гнилых топях и найти Мару', loc:'swamp', x:17, y:62},
  {d:'Забрать резонатор глушителя на насосной станции', loc:'swamp', x:63, y:17},
  {d:'Переждать выброс в укрытии', loc:'swamp', x:63, y:17},
  {d:'Вернуть резонатор Маре', loc:'swamp', x:17, y:62},
  {d:'Пройти Мёртвый город и уничтожить излучатель Ордена на телевышке', loc:'city', x:64, y:12},
  {d:'Проникнуть на Северную станцию', loc:'station', x:30, y:40},
  {d:'Добраться до Сердца Зоны', loc:'station', x:30, y:16},
  {d:'Поговорить с Лисом', loc:'station', x:27, y:15},
  {d:'Зона ждёт твоего решения', loc:'station', x:30, y:13},
];
const SIDE = {
  s1:{t:'Слеза для Бороды', stages:['Принести Бороде артефакт «Янтарная слеза»'], loc:'junk', x:13, y:57},
  s2:{t:'Рюкзак Шнурка', stages:['Забрать рюкзак Шнурка с военного блокпоста на юге','Вернуть рюкзак Шнурку'], loc:'cordon', x:30, y:61},
  s3:{t:'Старый секач', stages:['Убить Старого секача на востоке топей','Вернуться к Ершу'], loc:'swamp', x:62, y:62},
};

const NOTES = {
  intro:{t:'Запись 1. Сыч', x:'Двадцать лет назад над Северной станцией встало зелёное зарево. С тех пор вокруг неё растёт Зона: аномалии, мутанты, артефакты, за которые на Большой земле платят как за золото.\n\nПолгода назад мой младший брат Лис ушёл туда за большим кушем и пропал. Последнее, что пришло с его ПДА: «Я слышу, как оно бьётся. Не ищи меня».\n\nЯ ищу.'},
  taras:{t:'Сведения Тараса', x:'Лис продал Тарасу карту подвалов НИИ «Полюс». Потом связался с бандой Хромого из Ржавого поля, и больше его никто не видел. У Хромого есть ключ-карта от подвала.'},
  boroda:{t:'Слова Бороды', x:'Хромой хвастался, что «сдал одного умника в подвал вместо себя». Логово банды — ангар на северо-востоке Ржавого поля.'},
  scient:{t:'Записка учёного', x:'«...сектор 4 перестал отвечать на третий день. Свет гаснет сам. Мы видели фигуры, которые видно, только когда они рядом. Объект «Сердце» на станции излучает в ритме 52 удара в минуту. Это не машина. Это...»'},
  lispda:{t:'ПДА Лиса', x:'«Сыч, если ты это читаешь, значит, упёрся, как всегда. Хромой продал меня Ордену. Их ведут к Сердцу на станции, говорят, оно исполняет то, о чём просят. Я иду с ними, другого выхода нет. Дорога на север, через Гнилые топи. Найди Мару из Вольных, она знает, как пройти город».'},
  mara:{t:'Рассказ Мары', x:'Орден держит Мёртвый город пси-излучателем на старой телевышке. Без защиты там сходят с ума за полчаса. Пси-шлем можно собрать, но нужен резонатор с насосной станции на востоке топей.'},
  emit:{t:'Излучатель уничтожен', x:'Вышка замолчала. Орден потерял связь с Сердцем, но путь на Северную станцию открыт. Лис где-то там.'},
};

// ===================== ПОБОЧНЫЕ (новые) =====================
Object.assign(SIDE,{
  garage:{t:'Пленник гаража', stages:['Перебить бандитов в старом гараже на западе','Поговорить с пленником Толиком'], loc:'cordon', x:9, y:14},
  courier:{t:'Посылка курьера', stages:['Найти посылку погибшего курьера у поля аномалий','Отнести посылку Тарасу'], loc:'cordon', x:51, y:15},
  raid:{t:'Набег на базу', stages:['Отбить налёт бандитов на базу Вольных','Поговорить с Бородой'], loc:'junk', x:24, y:58},
  medic:{t:'Лекарство для Ивы', stages:['Принести Иве 3 хвоста слепого пса'], loc:'junk', x:10, y:58},
  archive:{t:'Архив «Полюса»', stages:['Найти документы в НИИ и в подвале','Отнести документы профессору Гаеву'], loc:'nii', x:6, y:46},
  patrol:{t:'Пропавший патруль', stages:['Найти ПДА пропавших патрульных Вольных','Вернуться к Маре'], loc:'swamp', x:17, y:62},
  nest:{t:'Гнездо прыгунов', stages:['Уничтожить прыгунов в гнезде на северо-западе топей','Вернуться к Кузе'], loc:'swamp', x:13, y:15},
  hawk:{t:'Ястреб', stages:['Убить снайпера Ордена по кличке Ястреб на северо-западе города'], loc:'city', x:8, y:9},
});
const JOBNEED={garage:4, raid:6, nest:5, archive:3, patrol:3, courier:1};
const JOBTEXT={archive:'Документы', patrol:'ПДА патрульных', garage:'Бандиты в гараже', raid:'Налётчики', nest:'Прыгуны'};
function sideDone(k){ const s=S.side[k]; return s===9||(k==='s1'&&s===1)||((k==='s2'||k==='s3')&&s===2); }

// Основное задание с динамическими подзадачами
function mainQuest(){
  const q=MAIN[S.stage]; if(!q) return null;
  if(S.stage===5&&!S.flags.power){ const n=['gen1','gen2'].filter(k=>S.flags['sw_'+k]).length;
    const t=n===0?{x:17,y:30}:(!S.flags.sw_gen1?{x:17,y:30}:{x:43,y:30});
    return {d:'Запустить резервный генератор НИИ: включить рубильники ('+n+'/2)',loc:'nii',x:t.x,y:t.y}; }
  if(S.stage===11&&!S.flags.scout) return {d:'Освободить разведчика Вольных Гриню из плена Ордена',loc:'city',x:21,y:23};
  if(S.stage===13&&!S.flags.contours){ const ks=['c1','c2','c3'], pos={c1:[7,46],c2:[53,42],c3:[44,62]}; const left=ks.filter(k=>!S.flags['sw_'+k]);
    const k=left[0]||'c1'; return {d:'Отключить пси-контуры станции ('+(3-left.length)+'/3)',loc:'station',x:pos[k][0],y:pos[k][1]}; }
  return q;
}
