import { createRequire } from 'node:module'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
const root = resolve(process.env.MAP_REPOSITORY_ROOT ?? fileURLToPath(new URL('../../..', import.meta.url)))
const phase = process.argv[2] ?? 'after'
if (!['before', 'after'].includes(phase)) throw new Error('Choose before or after.')
const baselineRef = process.env.MATERIAL_BASELINE_REF
if (baselineRef && phase !== 'before') throw new Error('A baseline renderer is only for before observations.')
const rendererFile = 'apps/web/src/editor/view/paper-renderer.ts'
const baselineSource = baselineRef ? execFileSync('git', ['show', `${baselineRef}:${rendererFile}`], { cwd: root, encoding: 'utf8' }) : null
const output = resolve(process.env.MAP_EVIDENCE_DIRECTORY ?? join(root, 'docs/evidence/2026-10-01-issue87/materials', phase))
await mkdir(output, { recursive: true })
const require = createRequire(join(root, 'apps/web/package.json'))
const { createServer } = await import(pathToFileURL(require.resolve('vite')).href)
const { chromium, webkit } = require('playwright')
const server = await createServer({ root: join(root, 'apps/web'), configLoader: 'runner', envDir: false, cacheDir: join(root, 'output/playwright/editor-material-cache', phase), logLevel: 'error', plugins:[{name:'material-fixture',enforce:'pre',load(id){if(baselineSource && id === join(root,rendererFile))return baselineSource},configureServer(server){server.middlewares.use('/__materials', (_, response) => { response.setHeader('Content-Type', 'text/html'); response.end('<!doctype html><style>body{font:16px sans-serif;background:#e6dfcd}canvas{width:1024px;height:576px}#status{white-space:pre-wrap}.samples{display:flex;gap:8px}.samples canvas{width:190px;height:170px}figure{margin:0}figcaption{max-width:190px;font-size:12px}</style><h1>Editor material Canvas fixture</h1><canvas id="main" width="1024" height="576"></canvas><pre id="status"></pre>') })}}], server: { host: '127.0.0.1', port: 0 } })
await server.listen()
const address = server.httpServer.address(), origin = `http://127.0.0.1:${address.port}`
const report = { phase, ...(baselineRef ? { baselineRef, baselineScope:'Only the editor renderer is served verbatim from this Git ref. The current model uses omitted-size/default placement in before cases.' } : {}), boundary: 'Isolated Vite and in-memory document; actual browser Canvas + production EditorModel/renderPaperMap. Harness catches individual render exceptions to record evidence only; no app-level recovery claim. No account, API, database, saved version or external write.', sourceSha256: {}, results: [] }
for (const file of [rendererFile, 'apps/web/src/editor/core/editor-model.ts', 'apps/web/src/art/paper-atlas.ts']) report.sourceSha256[file] = createHash('sha256').update(file === rendererFile && baselineSource ? baselineSource : await readFile(join(root,file))).digest('hex')
try {
  for (const [name,type] of [['chromium',chromium],['webkit',webkit]]) {
    const browser = await type.launch({ headless: true })
    try {
      const page = await browser.newPage({ viewport: {width:1100,height:360} })
      await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
      await page.goto(`${origin}/__materials`)
      const results = await page.evaluate(async ({ phase, root }) => {
        const { EditorModel } = await import('/src/editor/core/editor-model.ts')
        const { renderPaperMap } = await import('/src/editor/view/paper-renderer.ts')
        const { COMPONENTS, createLevelV2, canonicalJson } = await import('/@fs' + root + '/packages/contracts/dist/index.js')
        const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d'), results = []
        const overlay = {selectedIds:[],grid:true,back:false,front:false,links:false}
        const themes = ['paper-theatre-v1','pixel-ruins-v1','glowworm-gouache-v1']
        for (const theme of themes) for (const kind of ['rockfall','blizzard','climbWall','piton','fallZone']) {
          const base = createLevelV2(), blank = {...base, assetPackId:theme, terrain:Array(32*18).fill('empty'), entities:[], channels:[], links:[]}
          let next = 0; const model = new EditorModel(blank, () => 'fixture-' + (++next)), before = model.getSnapshot()
          const size = {width:COMPONENTS[kind].width[2],height:Math.min(COMPONENTS[kind].height[2],12)}
          for (const [state,point,configured] of [['default-preview',{x:1,y:1},undefined],['invalid-preview',{x:31,y:17},undefined],['configured-preview',{x:1,y:1},size]]) {
            if (phase === 'before' && configured) continue
            let previewModel=model
            if(kind==='piton' && state==='invalid-preview'){
              // A one-cell piton fits the far corner. Reach the entity budget
              // instead, retaining an invalid ghost through the real model.
              const seed=model.previewPlacement(kind,{x:1,y:1}).entity
              previewModel=new EditorModel({...blank,channels:[{id:'pulse',source:'audioPulse',fallback:'pulse'}],entities:Array.from({length:256},(_,i)=>({...seed,id:'existing-'+i,binding:'pulse'}))})
            }
            const previewBefore=previewModel.getSnapshot(), preview = previewModel.previewPlacement(kind,point,configured)
            if(state==='invalid-preview' && preview.valid)throw new Error('Expected an invalid placement fixture for '+kind)
            let error = null
            try { renderPaperMap(ctx,{width:1024,height:576},{x:0,y:0,scale:1},blank,{...overlay,placement:preview.entity?{entity:preview.entity,valid:preview.valid}:null}) } catch (e) {error=e.message}
            results.push({theme,kind,state,valid:preview.valid,reason:preview.reason,error,dimensions:preview.entity?{width:preview.entity.width,height:preview.entity.height}:null,historyUnchanged:previewModel.getSnapshot()===previewBefore && model.getSnapshot()===before})
          }
          if (phase === 'before') {
            const expanded={...blank,dimensions:{width:64,height:80,tileSize:32},terrain:Array(64*80).fill('empty'),decorations:{back:Array(64*80).fill('none'),front:Array(64*80).fill('none')}}
            const selected=new EditorModel(expanded,()=> 'selected-'+kind), id=selected.place(kind,{x:1,y:1}); selected.select([id])
            let error=null; try{renderPaperMap(ctx,{width:1024,height:576},{x:0,y:0,scale:.5},selected.getSnapshot().document,{...overlay,selectedIds:[id]})}catch(e){error=e.message}
            results.push({theme,kind,state:'selected-default-in-valid-expanded-document',error,selectionRetained:selected.getSnapshot().selectedIds.includes(id)})
          }
          if (phase !== 'before') {
            const id=model.place(kind,{x:1,y:1},size); model.select([id]); const placed=model.getSnapshot().document.entities.find(e=>e.id===id)
            if(kind==='piton')model.parameters(id,{ropeLength:120});else model.editEntity(id,{height:COMPONENTS[kind].height[0]}); const edited=model.getSnapshot().document
            let error=null; try {renderPaperMap(ctx,{width:1024,height:576},{x:0,y:0,scale:1},edited,{...overlay,selectedIds:[id]})}catch(e){error=e.message}
            const reopened=new EditorModel(JSON.parse(canonicalJson(edited))); reopened.select([id]); reopened.move([id],1,0); const reopenedEditable=reopened.getSnapshot().revision===1 && reopened.getSnapshot().selectedIds.includes(id); reopened.undo()
            model.undo(); const undoRestoresHeight=model.getSnapshot().document.entities.find(e=>e.id===id).height===placed.height
            model.undo(); const undoRemovesPlacement=model.getSnapshot().document.entities.length===0
            model.redo(); const redoRestoresPlacement=model.getSnapshot().document.entities.find(e=>e.id===id)?.height===placed.height
            results.push({theme,kind,state:'selected-edit-roundtrip-undo-redo',error,selected:model.getSnapshot().selectedIds,roundtrip:canonicalJson(reopened.getSnapshot().document)===canonicalJson(edited),reopenedEditable,undoRestoresHeight,undoRemovesPlacement,redoRestoresPlacement})
          }
        }
        document.querySelector('#status').textContent=`${results.length} actual Canvas observations; errors: ${results.filter(r=>r.error).length}`
        window.materialSamples = theme => {
          document.querySelector('#main').hidden=true; document.querySelector('.samples')?.remove()
          document.querySelector('h1').textContent=`${phase} · ${theme} · selected material marks`
          const group=document.createElement('div'); group.className='samples';document.body.insertBefore(group,document.querySelector('#status'))
          for(const kind of ['rockfall','blizzard','climbWall','piton','fallZone']){
            const figure=document.createElement('figure'), surface=document.createElement('canvas'), caption=document.createElement('figcaption');surface.width=190;surface.height=170
            figure.append(surface,caption);group.append(figure)
            const base=createLevelV2(), definition=COMPONENTS[kind], entity={id:kind,kind,x:1,y:1,width:definition.width[0],height:Math.max(definition.height[0],Math.min(3,definition.height[2])),definitionVersion:definition.version,rotation:0,parameters:{},binding:null,activation:null,track:[]}
            let error=null;try{renderPaperMap(surface.getContext('2d'),{width:190,height:170},{x:10,y:10,scale:1},{...base,assetPackId:theme,entities:[entity],terrain:Array(32*18).fill('empty')},{...overlay,selectedIds:[kind]})}catch(e){error=e.message}
            caption.textContent=kind+(error?' · '+error:' · selected')
          }
        }
        return results
      }, {phase,root})
      report.results.push(...results.map(r=>({browser:name,...r})))
      const representativeThemes=name==='chromium'?['paper-theatre-v1','glowworm-gouache-v1']:['pixel-ruins-v1']
      for(const theme of representativeThemes){await page.evaluate(theme=>window.materialSamples(theme),theme);await page.screenshot({path:join(output,`${name}-${theme}.png`),fullPage:true})}
    } finally {await browser.close()}
  }
  report.status=phase==='before'?'observed':report.results.every(r=>!r.error && (r.historyUnchanged??true) && (r.roundtrip??true) && (r.reopenedEditable??true) && (r.undoRestoresHeight??true) && (r.undoRemovesPlacement??true) && (r.redoRestoresPlacement??true))?'passed':'failed'
  await writeFile(join(output,'browser-results.json'),JSON.stringify(report,null,2)+'\n')
  console.log(JSON.stringify({phase,status:report.status,cases:report.results.length,renderErrors:report.results.filter(r=>r.error).length,output}))
  if(report.status==='failed')process.exitCode=1
}finally{await server.close()}
