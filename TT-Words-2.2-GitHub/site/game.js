'use strict';
(function(root){
  const valid = w => typeof w === 'string' && Array.from(w).length >= 2 && Array.from(w).length <= 5 && /^[а-щьюяєіїґ]+(?:’[а-щьюяєіїґ]+)*$/u.test(w);
  const normalize=s=>String(s??'').normalize('NFC').toLocaleLowerCase('uk-UA').replace(/[’ʼ`]/g,"'").trim();
  const tokens=s=>normalize(s).match(/[а-яіїєґ]+(?:'[а-яіїєґ]+)*/gu)||[];
  const TOPICS=[
    ['Тварини','тварини звірі фауна тварина звір','кіт пес собака вовк лис лисиця лев тигр рись заєць їжак миша щур коза вівця кінь осел кабан лось бик зубр кріт бобр жаба змія вуж риба акула кит дельфін краб рак жук муха бджола оса комар птах гуска качка сова орел грак сокіл індик','тварин звір ссавц гризун плазун птах комах риб'],
    ['Їжа','їжа харчі продукти страви кулінарія їсти','хліб сир чай кава вода сік суп борщ каша рис плов омлет салат м’ясо сало риба яйце мед цукор сіль перець біб горіх груша слива плід диня кавун лимон манго ківі торт крем желе соус','харч їстів страв напо кулінар фрукт овоч молоч випік м’яс'],
    ['Природа','природа довкілля ландшафт','ліс море поле річка озеро гора скеля степ луг болото крига сніг дощ сонце мох торф крона обрій пісок камінь глина','природ рослин дерев водо водойм гірськ ґрунт ландшафт мінерал'],
    ['Погода','погода клімат стихія','дощ сніг вітер град мороз спека буря шторм туман хмара грім іній роса сонце крига','опад атмосфер погод клімат вітр мороз хмар'],
    ['Рослини','рослини ботаніка флора дерева квіти','мох осока крона пилок зерно квіти дуб бук клен сосна липа вишня слива груша трава овес жито рис мак лілія ірис','рослин ботаніч дерев трав насін листя квітк плод'],
    ['Море','море океан кораблі мореплавство','море якір весло шторм трап риба човен судно хвиля порт пляж краб кит акула риф берег','морськ океан кораб судноплав човн судн водойн'],
    ['Техніка','техніка технології електроніка інформатика комп’ютери','пульт струм сопло сплав вузол анод шунт октет біт байт файл диск дріт мотор насос реле діод код екран','пристр електр техніч механіз комп’ют цифров програм електрон'],
    ['Спорт','спорт тренування ігри фітнес','м’яч біг бокс дзюдо регбі теніс матч гол пас сет тур раунд старт фініш лижі шайба корт ринг','спорт тренув змаган гравц атлет футбол теніс'],
    ['Музика','музика звук спів пісні','гамма ритм тембр фуга октет нота хор тон бас вальс арфа баян орган пісня опера джаз рок','музич музик звуків звучан спів мелод оркестр'],
    ['Побут','побут дім будинок меблі предмети','ліжко стіл двері вікно чашка ложка сумка поріг димар маска лампа шафа диван мило килим відро миска кран ніж ваза','посуд мебл приміщ побут дверн домаш господар'],
    ['Наука','наука фізика хімія біологія','квант іон анод спін кварц геном ефір флюс базис атом лазер фотон плазма хвиля заряд','фізич хіміч атом молекул генет електрон мінерал науков'],
    ['Людина','людина тіло анатомія здоров’я медицина','рука нога зуб око пульс серце мозок кров шкіра вухо ніс язик палець лікар нерв','тіла організ анатом кров артері медич органів'],
    ['Місто','місто архітектура будівлі','парк вежа шахта сцена архів площа храм міст двір дах дім стіна брама зал музей школа','споруд будів міськ архітект вулиц'],
    ['Історія','історія давнина середньовіччя','рать кметь жрець ярмо мито каста культ етнос канон князь цар хан воїн щит меч спис','давн історич середньовіч антич військ княз'],
    ['Космос','космос астрономія планети','сонце місяць зірка комет орбіта космос марс венера кратер небо астро','косміч астроном планет зорян небес орбіт']
  ].map(([name,aliases,words,roots])=>({name,aliases:tokens(aliases),words:new Set(tokens(words)),roots:tokens(roots)}));
  const topicKey=s=>tokens(s).join(' ');
  const stop=new Set(['та','або','про','для','і','й','з','на','у','в','до','по','із','зі']);
  function stem(t){return t.length>=6?t.replace(/(?:ами|ями|ові|еві|ого|ому|ими|им|ій|ий|а|я|и|і|у|ю|е|о)$/u,''):t;}
  function matcher(query){
    const key=topicKey(query); if(!key)return ()=>true;
    const known=TOPICS.find(t=>topicKey(t.name)===key||t.aliases.includes(key));
    if(known)return e=>known.words.has(normalize(e.word))||tokens(e.hint).some(t=>known.roots.some(r=>t.startsWith(r)));
    const q=tokens(key).filter(t=>!stop.has(t)); if(!q.length)return ()=>false;
    return e=>{const hay=tokens(`${e.word} ${e.hint||''}`);return q.every(t=>hay.some(h=>h===t||(stem(t).length>=4&&stem(h)===stem(t))||(t.length>=4&&h.startsWith(t))));};
  }
  function shuffle(items,random=Math.random){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  function createGame(entries,random=Math.random){
    const pool=[...new Map(entries.filter(x=>valid(x.word)&&['easy','medium','hard','expert'].includes(x.level)).map(x=>[x.word,x])).values()];
    const bags=new Map(),previous=new Map(),cache=new Map();
    function eligible(level,hintsOnly=false,length=0,topic=''){
      const key=JSON.stringify([level,hintsOnly,length,topicKey(topic)]);if(cache.has(key))return cache.get(key);
      const match=matcher(topic);const items=pool.filter(x=>(level==='mixed'||x.level===level)&&(!hintsOnly||x.hint)&&(!length||Array.from(x.word).length===length)&&match(x));
      if(cache.size>=60)cache.delete(cache.keys().next().value);cache.set(key,items);return items;
    }
    function availableTopics(level,hintsOnly=false,length=0){return TOPICS.map(t=>({name:t.name,count:eligible(level,hintsOnly,length,t.name).length})).filter(t=>t.count>=5);}
    function draw(level,hintsOnly=false,length=0,topic=''){
      const items=eligible(level,hintsOnly,length,topic);if(items.length<5)return [];
      const key=JSON.stringify([level,hintsOnly,length,topicKey(topic)]);let bag=bags.get(key)||[];const selected=[];const last=new Set(previous.get(key)||[]);
      while(selected.length<5){if(!bag.length){const used=new Set(selected.map(x=>x.word));const available=items.filter(x=>!used.has(x.word));bag=[...shuffle(available.filter(x=>last.has(x.word)),random),...shuffle(available.filter(x=>!last.has(x.word)),random)];}const next=bag.pop();if(!selected.some(x=>x.word===next.word))selected.push(next);}
      bags.set(key,bag);previous.set(key,selected.map(x=>x.word));return selected;
    }
    return {eligible,draw,availableTopics,total:pool.length};
  }
  const api={createGame,shuffle,valid,topicKey,topicNames:TOPICS.map(t=>t.name)};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TT_GAME=api;
})(typeof window==='undefined'?globalThis:window);
