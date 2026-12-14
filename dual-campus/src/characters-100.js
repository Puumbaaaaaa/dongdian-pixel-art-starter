/* 云上东电 · 100 位原生 16×32 像素小人同风格角色引擎
 * - 严格对齐地图内原生像素小人（16×32 分辨率、1px 深色描边 #24222e、圆润 Q 版头身比、椭圆贴地阴影）
 * - 50 位女生 (F01-F50) + 50 位男生 (M01-M50) = 100 种不重样像素小人
 * - 支持正面 / 侧面 / 背面三视图 + 走路动画 + 地图实机渲染
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'neepu_stardew_avatar_v1';

  const STYLISH_NICKNAMES = [
    '星穹漫步者', '松江折光师', '东图守夜人', '北纬43°风吟', '云端筑梦师',
    '白桦林拾光', '紫晶观测员', '电光诗意体', '松花江雾屿', '星露谷旅人',
    '石头楼听风', '银杏叶书签', '暮色咖啡馆', '林荫道行者', '极光电路板',
    '霜雪绘星河', '早八逃逸舱', '东电浮光记', '松江夜航船', '微风与麦田',
    '落日调色盘', '月光自习室', '雪国小狐狸', '樱花代码诗', '青瓷听雨声',
    '暖阳邮递员', '雾凇收藏家', '星轨记录仪', '云上电电侠', '松江漫游癖',
  ];

  // Common Chinese surnames for gentle "no real name" privacy check
  const COMMON_SURNAMES = new Set(
    '赵钱孙李周吴郑王冯陈褚卫蒋沈韩杨朱秦尤许何吕施张孔曹严华金魏陶姜戚谢邹喻柏水窦章云苏潘葛奚范彭郎鲁韦昌马苗凤花方俞任袁柳酆鲍史唐费廉岑薛雷贺倪汤滕殷罗毕郝邬安常乐于时傅皮卞齐康伍余元卜顾孟平黄和穆萧尹姚邵湛汪祁毛禹狄米贝明臧计伏成戴谈宋茅庞熊纪舒屈项祝董梁杜阮蓝闵席季麻强贾路娄危江童颜郭梅盛林刁钟徐邱骆高夏蔡田樊胡凌霍虞万支柯昝管卢莫经房裘缪干解应宗丁宣贲邓郁单杭洪包诸左石崔吉钮龚程嵇邢滑裴陆荣翁荀羊於惠甄曲家封芮羿储靳汲邴糜松井段富巫乌焦巴弓牧隗山谷车侯宓蓬全郗班仰秋仲伊宫宁仇栾暴甘钭厉戎祖武符刘景詹束龙叶幸司韶郜黎蓟薄印宿白怀蒲邰从鄂索咸籍赖卓蔺屠蒙池乔阴郁胥能苍双闻莘党翟谭贡劳逄姬申扶堵冉宰郦雍卻璩桑桂濮牛寿通边扈燕冀郏浦尚农温别庄晏柴瞿阎充慕连茹习宦艾鱼容向古易慎戈廖庾终暨居衡步都耿满弘匡国文寇广禄阙东欧殳沃利蔚越夔隆师巩厍聂晁勾敖融冷辛阚那简饶空曾毋沙乜养鞠须丰巢关蒯相查后荆红游竺权逯盖益桓公'.split('')
  );

  function looksLikeRealName(raw) {
    const s = String(raw || '').trim();
    if (!s) return { ok: false, reason: '请先取一个高级/有趣的网名哦！' };
    if (s.length < 2) return { ok: false, reason: '网名至少需要 2 个字，换一个更有格调的吧！' };
    // Pure 2-3 Han characters starting with a common Chinese surname & no creative words
    const isPure23Han = /^[\u4e00-\u9fa5]{2,3}$/.test(s);
    const creativeHints = /[云星月风雪花光影梦海山林电码喵汪狐龙猫酱哥姐弟妹侠客师君生阁斋亭轩坊屋社馆岛屿湾川河江湖夜晨暮秋春冬夏糖茶咖豆]/;
    if (isPure23Han && COMMON_SURNAMES.has(s[0]) && !creativeHints.test(s)) {
      return {
        ok: false,
        reason: '这个名字很像真实姓名哦！为了保护隐私，请填一个更有格调的网名，或点右侧「✨ 随机高级网名」～',
      };
    }
    return { ok: true, reason: '' };
  }

  const SKINS = [
    { main: '#f6caa4', shade: '#e3a57d', hi: '#fde2c8' },
    { main: '#f4c3a0', shade: '#d49270', hi: '#ffe4cc' },
    { main: '#efb98e', shade: '#c98860', hi: '#fad5b4' },
    { main: '#e2a87e', shade: '#b5744e', hi: '#f2c4a0' },
    { main: '#fde0c6', shade: '#e0b090', hi: '#fff1e0' },
  ];

  const HAIR_COLORS = [
    { name: '曜石黑', main: '#2d2938', hi: '#524b66', dark: '#1a1724' },
    { name: '紫晶夜', main: '#4d3870', hi: '#8260ba', dark: '#2d1e47' },
    { name: '樱花粉', main: '#e68cae', hi: '#ffc2d9', dark: '#b35b7c' },
    { name: '暖阳金', main: '#e6b85c', hi: '#ffe194', dark: '#b38332' },
    { name: '栗子棕', main: '#7a4b32', hi: '#a86e4c', dark: '#4f2e1c' },
    { name: '霜雪银', main: '#cdd4e0', hi: '#f2f6ff', dark: '#8f99ad' },
    { name: '松江蓝', main: '#426ea8', hi: '#70a0db', dark: '#274673' },
    { name: '森系绿', main: '#44805c', hi: '#70b589', dark: '#275238' },
    { name: '酒红莓', main: '#8f3447', hi: '#c7586e', dark: '#5c1c29' },
    { name: '橘汽橙', main: '#de7840', hi: '#ffa873', dark: '#a34c1f' },
    { name: '烟雾灰', main: '#696e7d', hi: '#969cad', dark: '#434754' },
    { name: '奶茶棕', main: '#b38b6b', hi: '#dbb495', dark: '#805d43' },
    { name: '薄荷青', main: '#57b5a8', hi: '#8ce6d8', dark: '#327d73' },
    { name: '暮光紫', main: '#8d65bd', hi: '#be98eb', dark: '#5c3c85' },
  ];

  const EYE_COLORS = ['#7c4dff', '#3d74c7', '#d95b82', '#3d9959', '#cc7a29', '#b83b4a', '#24222e', '#329696'];

  const OUTFIT_THEMES = [
    { name: '东电学院蓝', primary: '#354f85', secondary: '#f2ebd9', accent: '#f0c862', bottom: '#27334f', shoe: '#3b2b22' },
    { name: '紫晶暗夜', primary: '#312842', secondary: '#8f5cd9', accent: '#d2b0ff', bottom: '#211c2b', shoe: '#2c2238' },
    { name: '星露谷农夫', primary: '#5c8f43', secondary: '#e8d8b5', accent: '#d98841', bottom: '#4a628a', shoe: '#6b4228' },
    { name: '樱花水手服', primary: '#f5eef2', secondary: '#e07a9c', accent: '#ffd670', bottom: '#3c4569', shoe: '#472c2a' },
    { name: '暖阳毛衣', primary: '#d48d4a', secondary: '#fff5e0', accent: '#8c4e2b', bottom: '#4d4137', shoe: '#593622' },
    { name: '复古风衣', primary: '#9c7c5c', secondary: '#f0e4ce', accent: '#b84b4b', bottom: '#38322c', shoe: '#33241c' },
    { name: '松江国风', primary: '#3d7068', secondary: '#f5efe0', accent: '#e3b85b', bottom: '#274742', shoe: '#2b2420' },
    { name: '运动卫衣', primary: '#c94c4c', secondary: '#f7f5f0', accent: '#333847', bottom: '#2f3545', shoe: '#e6e1d5' },
    { name: '星穹法师', primary: '#353263', secondary: '#5e58a3', accent: '#f7d568', bottom: '#222042', shoe: '#3a2c47' },
    { name: '薄荷咖啡师', primary: '#4f8c7a', secondary: '#fff6e6', accent: '#7a4e32', bottom: '#38302b', shoe: '#4d3222' },
    { name: '赛博机电', primary: '#2e3847', secondary: '#45b8cc', accent: '#ff7096', bottom: '#1f2530', shoe: '#283240' },
    { name: '秋日格纹', primary: '#8c3b3b', secondary: '#e8d7b7', accent: '#d4a34a', bottom: '#3b2c28', shoe: '#4a2e20' },
    { name: '雪国绒袄', primary: '#6389b8', secondary: '#f5f8fc', accent: '#e87a8c', bottom: '#344154', shoe: '#5e4031' },
    { name: '电音机车', primary: '#302e36', secondary: '#e8a838', accent: '#f25757', bottom: '#222129', shoe: '#1d1b21' },
  ];

  const F_HAIRS = ['long', 'twin', 'ponytail', 'bob', 'wavy', 'bun', 'braid'];
  const M_HAIRS = ['short', 'spiky', 'wolf', 'parted', 'curly', 'undercut', 'scholar'];

  const HEADGEARS = [
    { id: 'none', label: '清爽无饰' },
    { id: 'cap', label: '校园棒球帽' },
    { id: 'beret', label: '画家贝雷帽' },
    { id: 'witch_hat', label: '学院魔法帽' },
    { id: 'glasses', label: '金丝眼镜' },
    { id: 'headphones', label: '音乐耳机' },
    { id: 'cat_ears', label: '萌系猫耳' },
    { id: 'dragon_horns', label: '紫晶龙角' },
    { id: 'flower_crown', label: '星露花环' },
    { id: 'fox_ears', label: '雪狐耳' },
    { id: 'bunny_ears', label: '软萌兔耳' },
    { id: 'star_clip', label: '星光发卡' },
  ];

  const BACK_ITEMS = [
    { id: 'none', label: '轻装出行' },
    { id: 'backpack', label: '校园双肩包' },
    { id: 'scarf', label: '暖绒围巾' },
    { id: 'star_cape', label: '星穹斗篷' },
    { id: 'dragon_wings', label: '暗紫龙翼' },
    { id: 'angel_wings', label: '白羽披风' },
    { id: 'guitar', label: '民谣木吉他' },
    { id: 'fox_tail', label: '蓬松狐尾' },
    { id: 'cat_tail', label: '灵动猫尾' },
  ];

  const FEMALE_TITLES = [
    '东电蓝院学妹', '紫晶龙娘学妹', '樱花林画手', '电院双马尾学霸', '星露谷草莓农妹',
    '石头楼咖啡师', '松花江雪狐娘', '汉服社青瓷学姐', '吉他社民谣少女', '猫耳动漫部长',
    '魔法帽占星妹', '自动化甜酷女孩', '西区操场拉拉队', '暖阳毛衣书虫', '能动系薄荷学妹',
    '赛博电音少女', '秋日风衣摄影师', '雪国绒帽学姐', '兔耳烘焙社长', '天文台观星少女',
    '林荫道滑板女孩', '图书馆早八卷王', '艺术学院贝雷帽', '羽毛球社元气妹', '花房园艺精灵',
    '黑框代码魔女', '松江夜景漫步者', '复古胶片收藏家', '奶茶重度爱好者', '校园猫语翻译官',
    '星光发卡优等生', '冬日围巾学姐', '紫罗兰花坛守护', '电设大赛女战神', '古典钢琴社长',
    '银发异瞳幻术师', '橘汽活力拉满妹', '薄荷绿露营少女', '樱花粉甜心学妹', '红叶林诗意学姐',
    '暗夜龙翼萌娘', '白羽天使志愿者', '星穹斗篷旅人', '双肩包自习达人', '民谣弹唱小天才',
    '酒红莓复古学姐', '霜雪银发冰美人', '栗棕温柔班长', '暖金向日葵学妹', '云上东电首席萌主',
  ];

  const MALE_TITLES = [
    '东电蓝院学长', '紫晶龙裔学长', '东图通宵卷王', '校队篮球前锋', '星露谷农场学长',
    '石头楼吉他少年', '松花江雪狐少年', '国风折扇书生', '赛博机电工程师', '猫耳二次元同好',
    '星穹魔法学徒', '能动系阳光体育生', '西区跑道飞人', '暖阳针织学长', '薄荷手冲咖啡师',
    '电音耳机制作人', '秋日风衣建筑系', '雪国滑雪社长', '金丝眼镜辩手', '天文台摄影学长',
    '林荫道单车少年', '算法竞赛金牌哥', '贝雷帽素描少年', '足球社主力前锋', '温室植物研究员',
    '黑曜机车酷学长', '松江垂钓休闲王', '胶片相机文艺男', '烤冷面资深食客', '校园撸猫大师',
    '棒球帽街头少年', '冬日围巾暖男', '狼尾潮流街舞哥', '电设焊接全能王', '交响乐团小提琴',
    '银发高冷学生会', '橘汽元气新生', '森系露营领队', '蓝白校服清爽哥', '红叶林独行侠',
    '暗夜龙翼守夜人', '白羽守护骑士', '星穹披风测绘师', '双肩包研学先锋', '摇滚乐队主唱',
    '酒红格纹英伦范', '霜雪银发剑道部', '栗棕沉稳班长', '暖金阳光体委', '云上东电首席学长',
  ];

  const DEPARTMENTS = [
    '电气工程学院', '能源与动力学院', '自动化工程学院', '计算机学院',
    '建筑工程学院', '艺术学院', '经济管理学院', '机械工程学院',
    '外国语学院', '理学院',
  ];

  function build100Characters() {
    const list = [];
    for (let i = 0; i < 50; i++) {
      const isDragon = i === 1;
      const hairCol = i === 0 ? HAIR_COLORS[0] : isDragon ? HAIR_COLORS[1] : HAIR_COLORS[(i * 5 + 2) % HAIR_COLORS.length];
      const theme = i === 0 ? OUTFIT_THEMES[0] : isDragon ? OUTFIT_THEMES[1] : OUTFIT_THEMES[(i * 3 + 2) % OUTFIT_THEMES.length];
      const hairStyle = i === 0 ? 'long' : isDragon ? 'long' : F_HAIRS[(i * 2 + Math.floor(i / 7)) % F_HAIRS.length];
      const headgear = i === 0 ? HEADGEARS[0] : isDragon ? HEADGEARS[7] : HEADGEARS[(i * 5 + 1) % HEADGEARS.length];
      const backItem = i === 0 ? BACK_ITEMS[1] : isDragon ? BACK_ITEMS[4] : BACK_ITEMS[(i * 4 + 1) % BACK_ITEMS.length];
      const eyeCol = isDragon ? EYE_COLORS[0] : EYE_COLORS[(i * 3 + 6) % EYE_COLORS.length];
      const skin = SKINS[i % SKINS.length];
      const bottomStyle = i % 3 === 0 ? 'skirt_socks' : i % 3 === 1 ? 'thigh_boots' : 'pants';

      list.push({
        id: 'F' + String(i + 1).padStart(2, '0'),
        index: i + 1,
        gender: 'female',
        genderLabel: '女生',
        title: FEMALE_TITLES[i],
        dept: DEPARTMENTS[i % DEPARTMENTS.length],
        skin,
        hairStyle,
        hair: hairCol,
        eye: eyeCol,
        theme,
        bottomStyle,
        headgear,
        backItem,
      });
    }
    for (let i = 0; i < 50; i++) {
      const isDragon = i === 1;
      const hairCol = i === 0 ? HAIR_COLORS[0] : isDragon ? HAIR_COLORS[1] : HAIR_COLORS[(i * 5 + 3) % HAIR_COLORS.length];
      const theme = i === 0 ? OUTFIT_THEMES[0] : isDragon ? OUTFIT_THEMES[1] : OUTFIT_THEMES[(i * 3 + 1) % OUTFIT_THEMES.length];
      const hairStyle = i === 0 ? 'short' : isDragon ? 'wolf' : M_HAIRS[(i * 2 + Math.floor(i / 7)) % M_HAIRS.length];
      const headgear = i === 0 ? HEADGEARS[0] : isDragon ? HEADGEARS[7] : HEADGEARS[(i * 5 + 2) % HEADGEARS.length];
      const backItem = i === 0 ? BACK_ITEMS[1] : isDragon ? BACK_ITEMS[4] : BACK_ITEMS[(i * 4 + 2) % BACK_ITEMS.length];
      const eyeCol = isDragon ? EYE_COLORS[0] : EYE_COLORS[(i * 3 + 6) % EYE_COLORS.length];
      const skin = SKINS[(i + 1) % SKINS.length];
      const bottomStyle = i % 4 === 1 ? 'shorts' : 'pants';

      list.push({
        id: 'M' + String(i + 1).padStart(2, '0'),
        index: 51 + i,
        gender: 'male',
        genderLabel: '男生',
        title: MALE_TITLES[i],
        dept: DEPARTMENTS[(i + 3) % DEPARTMENTS.length],
        skin,
        hairStyle,
        hair: hairCol,
        eye: eyeCol,
        theme,
        bottomStyle,
        headgear,
        backItem,
      });
    }
    return list;
  }

  const CHARACTERS = build100Characters();

  // =========================================================================
  // 2. NATIVE 16×32 PIXEL-PERSON SPRITE RENDERER (EXACT CAMPUS.JS STYLE!)
  //    Draws onto a 24×34 pixel buffer with exact 1px auto-outline (#24222e)
  //    so every character looks 100% identical in craft & resolution to the map's
  //    built-in 16×32 pixel person!
  // =========================================================================
  const BW = 24, BH = 34;

  function buildPixelPersonBuffer(ch, view, walkFrame) {
    const grid = new Array(BW * BH).fill(null);
    const set = (x, y, col) => {
      x |= 0; y |= 0;
      if (x >= 1 && x < BW - 1 && y >= 1 && y < BH - 1) grid[y * BW + x] = col;
    };
    const rect = (x, y, w, h, col) => {
      for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) set(xx, yy, col);
    };

    const bob = walkFrame === 1 || walkFrame === 3 ? -1 : 0;
    const stride = walkFrame === 1 ? 1 : walkFrame === 3 ? -1 : 0;
    const cx = 12; // center of 24px buffer (body spans x=7..16 -> exact 10-12px body inside 16x32!)

    // Back accessories behind character (when viewing front/side)
    function drawBackAcc() {
      const b = ch.backItem.id;
      if (b === 'dragon_wings') {
        if (view === 'side') {
          rect(cx + 3, 16 + bob, 6, 4, '#5c3c82');
          rect(cx + 5, 17 + bob, 4, 2, '#9b6ae0');
          rect(cx + 3, 24 + bob, 6, 2, '#3c2559');
          set(cx + 8, 23 + bob, '#c494ff');
        } else {
          rect(cx - 9, 16 + bob, 5, 4, '#5c3c82');
          rect(cx + 4, 16 + bob, 5, 4, '#5c3c82');
          rect(cx - 8, 17 + bob, 3, 2, '#9b6ae0');
          rect(cx + 5, 17 + bob, 3, 2, '#9b6ae0');
          rect(cx + 4, 25 + bob, 5, 2, '#3c2559');
          set(cx + 8, 24 + bob, '#c494ff');
        }
      } else if (b === 'angel_wings') {
        if (view === 'side') {
          rect(cx + 3, 16 + bob, 5, 4, '#e6eeff');
          rect(cx + 4, 16 + bob, 3, 2, '#ffffff');
        } else {
          rect(cx - 8, 16 + bob, 4, 4, '#e6eeff');
          rect(cx + 4, 16 + bob, 4, 4, '#e6eeff');
          rect(cx - 7, 16 + bob, 2, 2, '#ffffff');
          rect(cx + 5, 16 + bob, 2, 2, '#ffffff');
        }
      } else if (b === 'star_cape') {
        if (view === 'side') rect(cx + 2, 16 + bob, 4, 10, ch.theme.primary);
        else {
          rect(cx - 5, 16 + bob, 10, 10, ch.theme.primary);
          rect(cx - 5, 25 + bob, 10, 1, ch.theme.accent);
        }
      } else if (b === 'backpack' && (view === 'back' || view === 'side')) {
        if (view === 'back') {
          rect(cx - 3, 17 + bob, 6, 7, ch.theme.secondary);
          rect(cx - 2, 21 + bob, 4, 2, ch.theme.accent);
        } else {
          rect(cx + 2, 17 + bob, 3, 6, ch.theme.secondary);
        }
      } else if (b === 'guitar' && (view === 'back' || view === 'side')) {
        rect(cx + (view === 'side' ? 2 : -2), 18 + bob, 4, 6, '#c9884a');
        rect(cx + (view === 'side' ? 3 : 2), 14 + bob, 2, 4, '#5c3822');
      } else if (b === 'fox_tail' || b === 'cat_tail') {
        const col = b === 'fox_tail' ? ch.hair.main : ch.hair.dark;
        rect(cx + 3, 24 + bob, 5, 3, col);
        set(cx + 7, 24 + bob, b === 'fox_tail' ? '#fff7eb' : ch.hair.hi);
      }
    }

    if (view !== 'back') drawBackAcc();

    // 1. LEGS & SHOES (y = 24..30, exact 16x32 native pixel-person proportion!)
    if (view === 'side') {
      const legCol = ch.bottomStyle === 'thigh_boots' ? ch.theme.shoe : ch.theme.bottom;
      if (stride === 0) {
        // Idle standing side legs
        rect(cx - 2, 24 + bob, 4, 5, legCol);
        rect(cx - 3, 28 + bob, 5, 2, ch.theme.shoe);
      } else if (stride > 0) {
        // Walk frame A: wide scissor-step! Front leg forward, back leg trailing
        rect(cx - 4, 24 + bob, 3, 4, legCol);
        rect(cx - 5, 28 + bob, 4, 2, ch.theme.shoe);
        rect(cx + 1, 24 + bob, 3, 4, ch.theme.bottom);
        rect(cx + 1, 27 + bob, 3, 2, ch.theme.shoe);
      } else {
        // Walk frame B: opposite scissor-step!
        rect(cx - 3, 24 + bob, 3, 4, ch.theme.bottom);
        rect(cx - 3, 27 + bob, 3, 2, ch.theme.shoe);
        rect(cx + 1, 24 + bob, 3, 4, legCol);
        rect(cx + 1, 28 + bob, 4, 2, ch.theme.shoe);
      }
    } else {
      const ly = 24 + bob;
      // Left & right legs (2px wide each, separated by 2px center)
      const legColL = ch.bottomStyle === 'thigh_boots' ? ch.theme.shoe : ch.theme.bottom;
      const legColR = legColL;
      rect(cx - 3, ly + stride, 2, 4, legColL);
      rect(cx + 1, ly - stride, 2, 4, legColR);
      if (ch.bottomStyle === 'thigh_boots' || ch.bottomStyle === 'skirt_socks') {
        rect(cx - 3, ly + stride, 2, 2, ch.skin.main);
        rect(cx + 1, ly - stride, 2, 2, ch.skin.main);
        if (ch.bottomStyle === 'skirt_socks') {
          rect(cx - 3, ly + 2 + stride, 2, 2, '#f5f0e8');
          rect(cx + 1, ly + 2 - stride, 2, 2, '#f5f0e8');
        }
      } else if (ch.bottomStyle === 'shorts') {
        rect(cx - 3, ly + 2 + stride, 2, 2, ch.skin.main);
        rect(cx + 1, ly + 2 - stride, 2, 2, ch.skin.main);
      }
      // Shoes
      rect(cx - 3, ly + 4 + stride, 2, 2, ch.theme.shoe);
      rect(cx + 1, ly + 4 - stride, 2, 2, ch.theme.shoe);
    }

    // 2. TORSO & ARMS (y = 16..24, crisp 8px torso + 2px sleeves)
    if (view === 'side') {
      rect(cx - 2, 16 + bob, 5, 8, ch.theme.primary);
      rect(cx - 2, 21 + bob, 5, 1, ch.theme.accent);
      // Animated swinging side arm opposite to legs!
      const armX = cx - 1 - stride;
      rect(armX, 17 + bob, 2, 5, ch.theme.secondary);
      set(armX, 22 + bob, ch.skin.main);
    } else {
      rect(cx - 4, 16 + bob, 8, 8, ch.theme.primary);
      if (view === 'front') {
        rect(cx - 2, 16 + bob, 4, 2, ch.theme.secondary);
        rect(cx - 1, 17 + bob, 2, 4, ch.theme.accent);
      }
      rect(cx - 4, 22 + bob, 8, 1, ch.theme.secondary);
      if (ch.gender === 'female' && ch.bottomStyle !== 'pants') {
        rect(cx - 5, 22 + bob, 10, 3, ch.theme.primary);
        rect(cx - 5, 24 + bob, 10, 1, ch.theme.accent);
      }
      // Arms
      rect(cx - 6, 17 + bob, 2, 5, ch.theme.primary);
      rect(cx + 4, 17 + bob, 2, 5, ch.theme.primary);
      set(cx - 6, 22 + bob, ch.skin.main);
      set(cx + 5, 22 + bob, ch.skin.main);
    }

    if (ch.backItem.id === 'scarf') {
      rect(cx - 4, 15 + bob, 8, 2, ch.theme.accent);
      if (view === 'front') rect(cx + 2, 17 + bob, 2, 3, ch.theme.accent);
    }

    // 3. HEAD & HAIR (y = 5..15, rounded 10×10 chibi head matching campus.js!)
    const hy = 5 + bob;
    if (view === 'side') {
      rect(cx - 4, hy + 1, 8, 9, ch.skin.main);
      rect(cx - 3, hy, 6, 10, ch.skin.main);
      // Side eye & blush
      set(cx - 3, hy + 5, ch.eye);
      set(cx - 3, hy + 6, '#24222e');
      set(cx - 2, hy + 7, '#f2a2a8');
      // Hair cap & back sweep
      rect(cx - 4, hy, 8, 4, ch.hair.main);
      rect(cx, hy + 3, 5, 7, ch.hair.main);
      rect(cx - 2, hy + 1, 4, 1, ch.hair.hi);
      if (ch.gender === 'female' && ['long', 'wavy', 'twin', 'ponytail'].includes(ch.hairStyle)) {
        rect(cx + 1, hy + 9, 4, 7, ch.hair.main);
      }
    } else if (view === 'back') {
      rect(cx - 5, hy + 1, 10, 9, ch.hair.main);
      rect(cx - 4, hy, 8, 10, ch.hair.main);
      rect(cx - 3, hy + 2, 6, 1, ch.hair.hi);
      rect(cx - 4, hy + 9, 8, 1, ch.hair.dark);
      if (ch.hairStyle === 'long' || ch.hairStyle === 'wavy') {
        rect(cx - 5, hy + 9, 10, 8, ch.hair.main);
      } else if (ch.hairStyle === 'twin') {
        rect(cx - 7, hy + 6, 2, 10, ch.hair.main);
        rect(cx + 5, hy + 6, 2, 10, ch.hair.main);
      } else if (ch.hairStyle === 'ponytail') {
        rect(cx - 2, hy + 8, 4, 9, ch.hair.main);
        rect(cx - 2, hy + 8, 4, 1, ch.theme.accent);
      }
    } else {
      // Front long hair back layer
      if (ch.hairStyle === 'long' || ch.hairStyle === 'wavy') {
        rect(cx - 6, hy + 6, 12, 11, ch.hair.dark);
      } else if (ch.hairStyle === 'twin') {
        rect(cx - 7, hy + 6, 2, 10, ch.hair.main);
        rect(cx + 5, hy + 6, 2, 10, ch.hair.main);
      } else if (ch.hairStyle === 'bun') {
        rect(cx - 6, hy - 1, 3, 3, ch.hair.main);
        rect(cx + 3, hy - 1, 3, 3, ch.hair.main);
      }
      // Rounded 10×10 face
      rect(cx - 5, hy + 1, 10, 9, ch.skin.main);
      rect(cx - 4, hy, 8, 10, ch.skin.main);
      rect(cx - 4, hy + 9, 8, 1, ch.skin.shade);
      // Crisp 1×2 cute pixel eyes (exact campus.js look!)
      set(cx - 3, hy + 5, ch.eye);
      set(cx - 3, hy + 6, '#24222e');
      set(cx + 2, hy + 5, ch.eye);
      set(cx + 2, hy + 6, '#24222e');
      // Soft blush
      set(cx - 4, hy + 7, '#f2a2a8');
      set(cx + 3, hy + 7, '#f2a2a8');
      // Hair crown & bangs
      rect(cx - 5, hy, 10, 4, ch.hair.main);
      rect(cx - 4, hy - 1, 8, 2, ch.hair.main);
      rect(cx - 3, hy + 1, 6, 1, ch.hair.hi);
      // Bang notches
      set(cx - 4, hy + 4, ch.hair.main);
      set(cx - 1, hy + 4, ch.hair.main);
      set(cx + 1, hy + 4, ch.hair.main);
      set(cx + 3, hy + 4, ch.hair.main);
      if (ch.gender === 'female' || ch.hairStyle === 'wolf') {
        rect(cx - 5, hy + 4, 1, 6, ch.hair.main);
        rect(cx + 4, hy + 4, 1, 6, ch.hair.main);
      }
      if (ch.hairStyle === 'spiky') {
        set(cx - 3, hy - 2, ch.hair.main);
        set(cx, hy - 2, ch.hair.main);
        set(cx + 3, hy - 2, ch.hair.main);
      }
    }

    // 4. HEADGEAR
    const hg = ch.headgear.id;
    if (hg === 'dragon_horns') {
      if (view === 'side') { rect(cx - 1, hy - 3, 2, 3, '#9b5ce6'); set(cx, hy - 4, '#e0b3ff'); }
      else {
        rect(cx - 5, hy - 3, 2, 3, '#9b5ce6'); set(cx - 5, hy - 4, '#e0b3ff');
        rect(cx + 3, hy - 3, 2, 3, '#9b5ce6'); set(cx + 4, hy - 4, '#e0b3ff');
      }
    } else if (hg === 'cat_ears' || hg === 'fox_ears') {
      if (view === 'side') rect(cx - 1, hy - 3, 2, 3, ch.hair.main);
      else {
        rect(cx - 5, hy - 3, 2, 3, ch.hair.main); set(cx - 4, hy - 2, '#ffb8c9');
        rect(cx + 3, hy - 3, 2, 3, ch.hair.main); set(cx + 3, hy - 2, '#ffb8c9');
      }
    } else if (hg === 'bunny_ears') {
      rect(cx - 4, hy - 5, 2, 5, '#fff5f8');
      if (view !== 'side') rect(cx + 2, hy - 5, 2, 5, '#fff5f8');
    } else if (hg === 'witch_hat') {
      rect(cx - 7, hy - 1, 14, 2, ch.theme.primary);
      rect(cx - 4, hy - 5, 8, 4, ch.theme.primary);
      rect(cx - 4, hy - 2, 8, 1, ch.theme.accent);
      rect(cx - 2, hy - 7, 4, 2, ch.theme.primary);
    } else if (hg === 'beret') {
      rect(cx - 5, hy - 2, 10, 3, ch.theme.secondary);
    } else if (hg === 'cap') {
      rect(cx - 5, hy - 2, 10, 3, ch.theme.primary);
      rect(cx - (view === 'side' ? 7 : 4), hy + 1, view === 'side' ? 5 : 8, 1, ch.theme.accent);
    } else if (hg === 'glasses' && view === 'front') {
      rect(cx - 4, hy + 5, 3, 1, '#e8c166');
      rect(cx + 1, hy + 5, 3, 1, '#e8c166');
      set(cx - 1, hy + 5, '#e8c166');
    } else if (hg === 'headphones') {
      rect(cx - 6, hy + 3, 1, 4, ch.theme.accent);
      rect(cx + 5, hy + 3, 1, 4, ch.theme.accent);
      rect(cx - 5, hy - 1, 10, 1, '#303442');
    } else if (hg === 'flower_crown') {
      const cols = ['#ff94b8', '#ffd859', '#b882e8', '#78c752'];
      for (let i = 0; i < 4; i++) rect(cx - 4 + i * 2, hy, 2, 1, cols[i]);
    } else if (hg === 'star_clip' && view === 'front') {
      rect(cx + 2, hy + 2, 2, 2, '#ffe169');
    }

    if (view === 'back') drawBackAcc();

    // Auto 1px crisp dark sprite outline (#24222e) — EXACT same technique as campus.js i.outline(G)!
    const out = grid.slice();
    const O = '#24222e';
    for (let y = 1; y < BH - 1; y++) {
      for (let x = 1; x < BW - 1; x++) {
        const i = y * BW + x;
        if (grid[i]) continue;
        if (grid[i - 1] || grid[i + 1] || grid[i - BW] || grid[i + BW]) {
          out[i] = O;
        }
      }
    }
    return out;
  }

  function blitBuffer(ctx, buf, ox, oy, scale) {
    // Soft elliptical shadow under feet
    ctx.fillStyle = 'rgba(24, 18, 30, 0.34)';
    ctx.fillRect(ox + 7 * scale, oy + 30 * scale, 10 * scale, 2 * scale);
    ctx.fillRect(ox + 8 * scale, oy + 29 * scale, 8 * scale, 1 * scale);
    for (let y = 0; y < BH; y++) {
      for (let x = 0; x < BW; x++) {
        const col = buf[y * BW + x];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale);
      }
    }
  }

  function renderTurnaround(canvas, ch, walkFrame = 0) {
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const W = canvas.width, H = canvas.height;
    ctx.fillStyle = '#2a2633';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let x = 0; x < W; x += 16) ctx.fillRect(x, 0, 1, H);
    for (let y = 0; y < H; y += 16) ctx.fillRect(0, y, W, 1);

    const scale = Math.max(3, Math.floor(Math.min(W / 86, (H - 22) / 36)));
    const viewW = BW * scale;
    const gap = Math.floor((W - viewW * 3) / 4);
    const oy = Math.floor((H - BH * scale) / 2) - 6;

    const views = [
      { id: 'front', label: '正面 FRONT (16×32)' },
      { id: 'side', label: '侧面 SIDE' },
      { id: 'back', label: '背面 BACK' },
    ];
    views.forEach((v, idx) => {
      const ox = gap + idx * (viewW + gap);
      const buf = buildPixelPersonBuffer(ch, v.id, walkFrame);
      blitBuffer(ctx, buf, ox, oy, scale);
      ctx.fillStyle = 'rgba(240, 228, 204, 0.78)';
      ctx.font = '11px "Fusion Pixel 12px Proportional SC", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(v.label, ox + viewW / 2, H - 8);
    });
  }

  function renderPortrait(canvas, ch) {
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const scale = Math.max(1, Math.floor(Math.min(canvas.width / BW, canvas.height / BH)));
    const ox = Math.floor((canvas.width - BW * scale) / 2);
    const oy = Math.floor((canvas.height - BH * scale) / 2);
    const buf = buildPixelPersonBuffer(ch, 'front', 0);
    blitBuffer(ctx, buf, ox, oy, scale);
  }

  function drawInGameSprite(g, sx, sy, ch, facing, isSitting, walkPhase, nickname) {
    const isLeft = facing === 'left' || facing === 'sw';
    const isRight = facing === 'right' || facing === 'se';
    const view = (facing === 'nw' || facing === 'ne' || facing === 'up')
      ? 'back'
      : (isLeft || isRight) ? 'side' : 'front';
    const frame = isSitting ? 0 : (Math.floor(walkPhase) & 3);
    const buf = buildPixelPersonBuffer(ch, view, frame);
    const ox = Math.round(sx - 12);
    const oy = Math.round(sy - (isSitting ? 27 : 30));

    if (isRight) {
      // Horizontally flip side buffer for right-facing walk!
      const flipped = new Array(BW * BH).fill(null);
      for (let y = 0; y < BH; y++) {
        for (let x = 0; x < BW; x++) flipped[y * BW + (BW - 1 - x)] = buf[y * BW + x];
      }
      blitBuffer(g, flipped, ox, oy, 1);
    } else {
      blitBuffer(g, buf, ox, oy, 1);
    }

    if (nickname) {
      g.font = '6px "Fusion Pixel 12px Proportional SC", sans-serif';
      g.textAlign = 'center';
      const label = String(nickname).slice(0, 12);
      const tw = Math.max(20, label.length * 6 + 6);
      const ty = oy + 1;
      g.fillStyle = 'rgba(28, 22, 34, 0.82)';
      g.fillRect((sx - tw / 2) | 0, (ty - 8) | 0, tw | 0, 8);
      g.fillStyle = '#fff5d6';
      g.fillText(label, sx, ty - 2);
    }
  }

  function loadSavedProfile() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const ch = CHARACTERS.find((c) => c.id === parsed.charId);
      if (!ch) return null;
      return { nickname: parsed.nickname || '星穹漫步者', gender: parsed.gender || ch.gender, char: ch };
    } catch {
      return null;
    }
  }

  function saveProfile(nickname, gender, charId) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        nickname: (nickname || '星穹漫步者').trim().slice(0, 16),
        gender,
        charId,
        savedAt: Date.now(),
      }));
    } catch {}
  }

  function parseHexRgba(hex) {
    const n = parseInt(String(hex).replace('#', ''), 16);
    return [(n >>> 16) & 255, (n >>> 8) & 255, n & 255, 255];
  }

  // Renders an exact 192x32 (12 frames x 16x32) RGBA sprite sheet matching campus.js Un(t, dir, col)!
  // Directions order: ['down', 'left', 'right', 'up'], 3 frames each (0=idle, 1=stepA, 2=stepB)
  function renderSpriteSheet192x32(ch) {
    const W = 192, H = 32;
    const data = new Uint8ClampedArray(W * H * 4);
    const dirs = ['down', 'left', 'right', 'up'];
    const cache = new Map();
    const rgbaOf = (hex) => {
      let v = cache.get(hex);
      if (!v) { v = parseHexRgba(hex); cache.set(hex, v); }
      return v;
    };

    for (let dIdx = 0; dIdx < 4; dIdx++) {
      const dir = dirs[dIdx];
      const view = dir === 'up' ? 'back' : (dir === 'left' || dir === 'right') ? 'side' : 'front';
      const flipX = dir === 'right';
      for (let col = 0; col < 3; col++) {
        const walkFrame = col === 0 ? 0 : col === 1 ? 1 : 3;
        const buf = buildPixelPersonBuffer(ch, view, walkFrame);
        const frameX = (dIdx * 3 + col) * 16;

        // Soft elliptical foot shadow at y = 29..31
        for (let sy = 29; sy <= 30; sy++) {
          for (let sx = 3; sx <= 12; sx++) {
            const dx = (sx - 7.5) / 5.2, dy = (sy - 29.5) / 1.5;
            if (dx * dx + dy * dy <= 1) {
              const idx = (sy * W + (frameX + sx)) * 4;
              data[idx] = 28; data[idx + 1] = 22; data[idx + 2] = 34; data[idx + 3] = 88;
            }
          }
        }

        // Blit central 16x32 slice (x = 4..19, y = 0..31 of our 24x34 buffer)
        for (let y = 0; y < 32; y++) {
          for (let x = 0; x < 16; x++) {
            const srcX = 4 + (flipX ? (15 - x) : x);
            const hex = buf[y * BW + srcX];
            if (!hex) continue;
            const [r, g, b, a] = rgbaOf(hex);
            const idx = (y * W + (frameX + x)) * 4;
            data[idx] = r; data[idx + 1] = g; data[idx + 2] = b; data[idx + 3] = a;
          }
        }
      }
    }
    return data;
  }

  global.NeepuCharacters100 = {
    STORAGE_KEY,
    CHARACTERS,
    STYLISH_NICKNAMES,
    looksLikeRealName,
    renderTurnaround,
    renderPortrait,
    renderSpriteSheet192x32,
    drawInGameSprite,
    loadSavedProfile,
    saveProfile,
  };
})(window);
