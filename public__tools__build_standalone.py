from pathlib import Path
import json,base64
root=Path(__file__).resolve().parents[1]
modules=['asset-fit','mission','map-data','water-data','world','economy','survival','controller','pose','rig-data','rig-motion','skin-repair','exploration','activities','atlas-ui','fallback','depth-renderer','three-renderer','main']
sources={m+'.js':(root/(m+'.js')).read_text() for m in modules}
assets={p.stem:base64.b64encode(p.read_bytes()).decode() for p in [root/'assets/player.glb',*(root/'assets/models').glob('*.glb')]}
html=(root/'index.html').read_text()
# Blob module graph permits launch from file:// without local fetches for any uploaded asset.
code='''const sources=__SOURCES__;const assets=__ASSETS__;globalThis.SKYLINE_ASSETS=assets;const urls={};for(const [name,source] of Object.entries(sources)){const code=source.replace(/((?:from\\s*|import\\s*\\(\\s*)["'])\\.\\/([^"']+)(["'])/g,(m,a,b,c)=>{if(!urls[b])throw Error('Missing bundled module '+b);return a+urls[b]+c;});urls[name]=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));}try{await import(urls['main.js']);}catch(e){document.body.insertAdjacentHTML('beforeend','<div style="position:fixed;left:20px;bottom:20px;background:white;padding:16px;z-index:999">게임 실행 오류: '+String(e).replaceAll('<','&lt;')+'</div>');console.error(e);}'''.replace('__SOURCES__',json.dumps(sources,ensure_ascii=False).replace('</','<\\/')).replace('__ASSETS__',json.dumps(assets,separators=(',',':')))
html=html.replace('<script type="module" src="main.js"></script>','<script type="module">'+code+'</script>')
assert 'src="main.js"' not in html
(root.parent/'SKYLINE_Nightfall_v24.html').write_text(html)
