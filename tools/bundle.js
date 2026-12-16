// Shared by the browser-based builder and the Node CLI. No network or packages.
(function (root) {
  'use strict';
  const css = ['styles.css','panels.css','phone.css'].map(f => 'src/' + f);
  // Scene parts share the scope of createWinterScene, including the seeded RNG.
  const sceneParts = ['src/tree.js','src/decor.js','src/meadow.js','src/starlight.js','src/orbit.js'];
  const scripts = [
    'src/layout.js','src/world.js','src/fallback.js','src/storage.js',
    'src/photos.js','src/flight.js','src/album.js',
    'music/score.js','music/instruments.js','src/audio.js',
    'src/sharing.js','src/viewport.js','src/app.js'
  ];
  const pictures = ['front','back','winter','writing'];
  const files = [
    'src/template.html','src/symbols.html', ...css, ...scripts, ...sceneParts,
    'vendor/THREE-LICENSE.txt','vendor/library.min.js','art/points.json',
    ...pictures.map(name => 'art/' + name + '.webp')
  ];
  // Input values are UTF-8 text or complete image data URLs, keyed by project path.
  function build(source) {
    function read(name) {
      if (!source[name]) throw Error('找不到文件或文件为空，' + name);
      return source[name].replace(/^\uFEFF/, '').replace(/\r\n?/g,'\n');
    }
    const symbols = read('src/symbols.html');
    const library = '/* Three.js r180, RoundedBoxGeometry, OrbitControls\n' +
      read('vendor/THREE-LICENSE.txt') + '*/\n' + read('vendor/library.min.js');
    const style = css.map(read).join('\n');
    const section = name => '\n// ---- ' + name + ' ----\n' + read(name);
    const parts = sceneParts.map(section).join('\n');
    const body = scripts.map(section).join('\n').replace('  // @scene-parts', () => parts);
    if (!body.includes('function startOrbit()')) throw Error('请保留 src/world.js 的场景插入标记。');
    const code = '\n(()=>{\n"use strict";\n' + body + '\n})();\n';
    // Parse without running the application or touching the user's album.
    try { new Function(code); }
    catch (e) { throw Error('JavaScript 语法错误，' + e.message); }
    if (/<\/script\s*>/i.test(code + library)) throw Error('脚本中含有未转义的 script 结束标签。');
    if (!library.includes('THREE')) throw Error('请检查 Three.js 预编译文件。');
    const points = JSON.parse(read('art/points.json'));
    if (!Array.isArray(points) || points.length !== 2 ||
        !points.every(side => Array.isArray(side) && side.length === 12)) {
      throw Error('请检查 art/points.json 中的正反面星星坐标。');
    }
    let html = read('src/template.html');
    const insert = (token, value) => {
      if (!html.includes(token)) throw Error('模板里缺少占位符 ' + token);
      html = html.replaceAll(token, () => value);
    };
    insert('<!--SYMBOLS-->', symbols);
    html = html.replace(/\{\{([a-z]+)\}\}/g, (_,name) => {
      if (!symbols.includes('id="ic-' + name + '"')) throw Error('图标不存在，' + name);
      return '<svg class="icon" aria-hidden="true"><use href="#ic-' + name + '"/></svg>';
    });
    insert('/*STYLES*/','\n' + style);
    insert('/*LIBRARY*/',library);
    insert('/*APP*/',code);
    insert('__COORDS__',JSON.stringify(points));
    for (const name of pictures) {
      const uri = read('art/' + name + '.webp');
      if (!uri.startsWith('data:image/webp;base64,UklGR')) throw Error('请使用 WebP 格式，art/' + name + '.webp');
      insert('__' + name.toUpperCase() + '__',uri);
    }
    if (!html.includes('id="tree-data"') || !html.includes('"mode":"template"')) {
      throw Error('src/template.html 必须为未填入照片的空白模板。');
    }
    return html;
  }
  const api = {files, build};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.StarWishBuilder = api;
})(globalThis);
